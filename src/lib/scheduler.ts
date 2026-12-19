import { newId } from "./ids";
import {
  isHeavySubject,
  isProtectedCommitment,
  lighterReplacement,
  SCORE_TARGETS,
  subjectKey,
} from "./subjects";
import {
  addDays,
  atIst,
  columnDateFor,
  durationMinutes,
  istDate,
  istMinutes,
  istParts,
  mondayOf,
} from "./time";
import type { Block, Commitment, PlanChange, TestScore, Tiredness } from "./types";

const BUFFER = 10;
const DAY_START = 7 * 60;
const PREFER_END = 22 * 60;
const WRAP_END = 22 * 60 + 45;

function cloneBlocks(blocks: Block[]): Block[] {
  return blocks.map((b) => ({ ...b }));
}

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return new Date(aStart) < new Date(bEnd) && new Date(bStart) < new Date(aEnd);
}

function change(partial: Omit<PlanChange, "id" | "included"> & { included?: boolean }): PlanChange {
  return { id: newId("chg"), included: partial.included ?? true, ...partial };
}

export function shortenedMinutes(duration: number): number {
  if (duration >= 85 && duration <= 100) return 60;
  if (duration >= 55 && duration <= 70) return 40;
  if (duration > 100) return Math.max(60, Math.round(duration * 0.67));
  if (duration > 40) return Math.max(30, duration - 15);
  return duration;
}

function occupies(blocks: Block[], start: string, end: string, ignore: Set<string>): boolean {
  return blocks.some((b) => !ignore.has(b.id) && overlaps(start, end, b.start, b.end));
}

function sundayRestWindow(date: string): { start: string; end: string } | null {
  if (istParts(`${date}T12:00:00+05:30`).weekday !== 0) return null;
  return { start: atIst(date, 13 * 60), end: atIst(date, 22 * 60 + 45) };
}

export function findOpenSlot(
  blocks: Block[],
  date: string,
  duration: number,
  ignore: Set<string> = new Set(),
  earliestMin = DAY_START,
): { start: string; end: string } | null {
  const rest = sundayRestWindow(date);
  const tryWindow = (from: number, to: number) => {
    for (let startMin = Math.max(from, earliestMin); startMin + duration <= to; startMin += 15) {
      if (startMin < DAY_START) continue;
      const start = atIst(date, startMin);
      const end = atIst(date, startMin + duration);
      if (rest && overlaps(start, end, rest.start, rest.end)) continue;
      const paddedStart = atIst(date, Math.max(DAY_START, startMin - BUFFER));
      const paddedEnd = atIst(date, startMin + duration + BUFFER);
      if (!occupies(blocks, paddedStart, paddedEnd, ignore) && !occupies(blocks, start, end, ignore)) {
        return { start, end };
      }
    }
    return null;
  };
  return tryWindow(DAY_START, PREFER_END) ?? tryWindow(PREFER_END, WRAP_END);
}

function upcomingTests(
  blocks: Block[],
  commitments: Commitment[],
  fromDate: string,
): { subject: string; date: string; title: string }[] {
  const until = addDays(fromDate, 7);
  const found: { subject: string; date: string; title: string }[] = [];
  for (const block of blocks) {
    if (!block.summary.toUpperCase().startsWith("EXAM:")) continue;
    const date = columnDateFor(block.start);
    if (date >= fromDate && date <= until) {
      found.push({ subject: subjectKey(block.summary) ?? block.summary, date, title: block.summary });
    }
  }
  for (const c of commitments) {
    if (!c.active || c.kind !== "test" || !c.onDate) continue;
    if (c.onDate >= fromDate && c.onDate <= until) {
      found.push({ subject: subjectKey(c.subject || c.title) ?? c.subject, date: c.onDate, title: c.title });
    }
  }
  return found;
}

function earliestMinute(date: string, today: string, now: Date): number {
  if (date !== today) return DAY_START;
  const rounded = Math.ceil(istMinutes(now) / 15) * 15;
  return Math.max(DAY_START, rounded);
}

function dayBlocks(blocks: Block[], date: string): Block[] {
  return blocks.filter((b) => columnDateFor(b.start) === date).sort((a, b) => a.start.localeCompare(b.start));
}

function remainingToday(blocks: Block[], date: string, now: Date): Block[] {
  const todays = dayBlocks(blocks, date).filter((b) => !b.completed && !b.pinned && !isProtectedCommitment(b.summary));
  const remaining = todays.filter((b) => new Date(b.end) > now);
  return remaining.length > 0 ? remaining : todays;
}

function isNonUrgent(block: Block, tests: { subject: string; date: string }[], today: string): boolean {
  if (block.pinned || block.completed || isProtectedCommitment(block.summary)) return false;
  const subject = subjectKey(block.summary);
  const soon = tests.find((t) => t.subject === subject && t.date <= addDays(today, 2));
  return !soon;
}

export function planTiredness(input: {
  level: Tiredness;
  blocks: Block[];
  commitments: Commitment[];
  today: string;
  now: Date;
}): { title: string; summary: string; changes: PlanChange[] } {
  const blocks = cloneBlocks(input.blocks);
  const tests = upcomingTests(blocks, input.commitments, input.today);
  const changes: PlanChange[] = [];

  if (input.level === "low") {
    const targets = remainingToday(blocks, input.today, input.now).filter((b) => !isRestLike(b));
    for (const block of targets) {
      const duration = durationMinutes(block.start, block.end);
      const next = shortenedMinutes(duration);
      if (next >= duration) continue;
      const newEnd = new Date(new Date(block.start).getTime() + next * 60000).toISOString();
      changes.push(
        change({
          kind: "resize",
          blockId: block.id,
          title: block.summary,
          reason: `Low tiredness: shorten this unlocked block from ${duration} min to ${next} min.`,
          before: snap(block),
          after: { ...snap(block), end: newEnd },
        }),
      );
      const breakStart = newEnd;
      const breakEnd = new Date(new Date(breakStart).getTime() + 15 * 60000).toISOString();
      const nextBlock = blocks
        .filter((b) => b.id !== block.id && columnDateFor(b.start) === input.today && new Date(b.start) >= new Date(breakStart))
        .sort((a, b) => a.start.localeCompare(b.start))[0];
      const fits = !nextBlock || new Date(breakEnd) <= new Date(nextBlock.start);
      if (fits && !occupies(blocks, breakStart, breakEnd, new Set([block.id]))) {
        changes.push(
          change({
            kind: "add",
            title: "Rest: Breather",
            reason: "Low tiredness: insert a 15-minute breather right after the shortened block.",
            after: {
              start: breakStart,
              end: breakEnd,
              summary: "Rest: Breather",
              description: "Short break. Stretch, water, no new study.",
              colorId: null,
            },
          }),
        );
      }
      block.end = newEnd;
    }
    return {
      title: "Low tiredness — shorten and add breaks",
      summary: "Remaining unlocked study blocks today are shortened, with 15-minute breathers in the freed time.",
      changes,
    };
  }

  const heavyToday = remainingToday(blocks, input.today, input.now).filter((b) => isHeavySubject(b.summary));
  let useMedium = input.level === "medium";
  const kept: string[] = [];

  if (input.level === "high") {
    for (const block of heavyToday) {
      const subject = subjectKey(block.summary);
      const soon = tests.find((t) => t.subject === subject);
      if (soon) {
        kept.push(block.summary);
        changes.push(
          change({
            kind: "keep",
            blockId: block.id,
            title: block.summary,
            reason: `High tiredness, but ${soon.title} is within the next 7 days (${soon.date}). This heavy subject stays in place. Other non-urgent blocks will be pushed instead.`,
            before: snap(block),
            after: snap(block),
            included: true,
          }),
        );
        useMedium = true;
      } else {
        const lighter = lighterReplacement(subject);
        const duration = Math.min(45, durationMinutes(block.start, block.end));
        const newEnd = new Date(new Date(block.start).getTime() + duration * 60000).toISOString();
        changes.push(
          change({
            kind: "replace",
            blockId: block.id,
            title: block.summary,
            reason: `High tiredness: no ${subject ?? "heavy"} test in the next 7 days, so this heavy block becomes a lighter task.`,
            before: snap(block),
            after: { start: block.start, end: newEnd, summary: lighter.summary, description: lighter.description, colorId: lighter.colorId || null },
          }),
        );
        block.summary = lighter.summary;
        block.end = newEnd;
        block.colorId = lighter.colorId || null;
      }
    }
    if (heavyToday.length === 0) {
      changes.push(
        change({
          kind: "note",
          title: "No heavy subject left today",
          reason: "High tiredness looks for Math, Math HL, Physics, and CS. None of those unlocked blocks remain today, so non-urgent blocks are pushed instead.",
          included: true,
        }),
      );
      useMedium = true;
    }
  }

  if (useMedium || input.level === "medium") {
    const movers = remainingToday(blocks, input.today, input.now).filter((b) => {
      if (input.level === "high" && isHeavySubject(b.summary) && kept.includes(b.summary)) return false;
      if (input.level === "high" && changes.some((c) => c.blockId === b.id && c.kind === "replace")) return false;
      return isNonUrgent(b, tests, input.today);
    });
    const weekEnd = addDays(mondayOf(input.today), 6);
    for (const block of movers) {
      const duration = durationMinutes(block.start, block.end);
      let placed: { start: string; end: string; date: string } | null = null;
      for (let date = addDays(input.today, 1); date <= addDays(weekEnd, 7); date = addDays(date, 1)) {
        const slot = findOpenSlot(blocks, date, duration, new Set([block.id]));
        if (slot) {
          placed = { ...slot, date };
          break;
        }
      }
      if (!placed) {
        changes.push(
          change({
            kind: "note",
            blockId: block.id,
            title: block.summary,
            reason: "No open slot later in the week that respects 07:00, buffers, Sunday rest, and pinned blocks.",
            before: snap(block),
          }),
        );
        continue;
      }
      changes.push(
        change({
          kind: "move",
          blockId: block.id,
          title: block.summary,
          reason: `${input.level === "high" ? "High tiredness fallback" : "Medium tiredness"}: push this non-urgent unlocked block to ${placed.date}, keeping 07:00 start, buffers, and Sunday rest.`,
          before: snap(block),
          after: { ...snap(block), start: placed.start, end: placed.end },
        }),
      );
      block.start = placed.start;
      block.end = placed.end;
    }
  }

  const title =
    input.level === "medium"
      ? "Medium tiredness — push non-urgent blocks"
      : "High tiredness — protect tested heavy subjects";
  const summary =
    kept.length > 0
      ? `Kept ${kept.join(", ")} because a test for that subject falls within 7 days. Other non-urgent blocks are proposed for later in the week.`
      : input.level === "high"
        ? "Heavy subjects without a test in the next 7 days are swapped for lighter work. Other non-urgent blocks can move later in the week."
        : "Non-urgent unlocked blocks move into open slots later in the week.";
  return { title, summary, changes };
}

function isRestLike(block: Block): boolean {
  return /^rest:/i.test(block.summary);
}

function snap(block: Block) {
  return { start: block.start, end: block.end, summary: block.summary, description: block.description, colorId: block.colorId };
}

export function planBrainDump(input: {
  text: string;
  blocks: Block[];
  commitments: Commitment[];
  today: string;
  now: Date;
}): { title: string; summary: string; changes: PlanChange[]; tiredness: Tiredness | null } {
  const text = input.text.toLowerCase();
  let tiredness: Tiredness | null = null;
  if (/(exhaust|really tired|very tired|drained|high tired)/.test(text)) tiredness = "high";
  else if (/(tired|low energy|medium tired|a bit tired)/.test(text)) tiredness = "medium";
  else if (/(fresh|energetic|low tired)/.test(text)) tiredness = "low";

  const changes: PlanChange[] = [];
  const subjects = ["math", "physics", "cs", "sat", "ieo", "econ", "korean", "french", "english", "schoolfind"].filter((s) =>
    text.includes(s) || (s === "math" && text.includes("math hl")) || (s === "korean" && text.includes("topik")),
  );

  if (/test|exam|mock/.test(text)) {
    const mentioned = ["physics", "math", "computer science", "cs", "economics", "econ", "english", "french", "sat", "ieo", "topik"].find((name) =>
      new RegExp(`${name}[^.]{0,24}(test|exam|mock)|(test|exam|mock)[^.]{0,24}${name}`).test(text),
    );
    const subject = mentioned === "computer science" ? "cs" : mentioned === "economics" ? "econ" : mentioned ?? subjects[0] ?? "math";
    const when = /tuesday/.test(text)
      ? nextWeekday(input.today, 2)
      : /tomorrow/.test(text)
        ? addDays(input.today, 1)
        : addDays(input.today, 3);
    changes.push(
      change({
        kind: "note",
        title: `Noted upcoming ${subject} test`,
        reason: `Brain dump mentions a test around ${when}. Heavy-subject protection will treat a matching test inside 7 days as a lock.`,
      }),
    );
  }

  let working = cloneBlocks(input.blocks);
  if (tiredness) {
    const tired = planTiredness({ ...input, level: tiredness, blocks: working });
    changes.push(...tired.changes);
    working = applyPreviewToBlocks(working, tired.changes);
  }

  for (const subject of subjects) {
    const label = subjectLabel(subject);
    const already = dayBlocks(working, input.today).some((b) => subjectKey(b.summary) === subjectKey(label) || b.summary.toLowerCase().includes(subject));
    if (already && tiredness) continue;
    const slot =
      findOpenSlot(working, input.today, 45, new Set(), earliestMinute(input.today, input.today, input.now)) ??
      findOpenSlot(working, addDays(input.today, 1), 45);
    if (!slot) continue;
    const colorId = subject === "math" || subject === "ieo" || subject === "french" ? "4" : subject === "physics" || subject === "cs" || subject === "sat" ? "6" : "8";
    const summary = `${label}: Brain-dump practice`;
    changes.push(
      change({
        kind: "add",
        title: summary,
        reason: `Brain dump asked to fit in ${label}. Placed in the next open slot at or after 07:00, with a buffer.`,
        after: { start: slot.start, end: slot.end, summary, description: `Added from brain dump: ${input.text.slice(0, 180)}`, colorId },
      }),
    );
    working.push({
      id: newId("tmp"),
      googleEventId: null,
      summary,
      description: "",
      start: slot.start,
      end: slot.end,
      colorId,
      pinned: false,
      completed: false,
      source: "ai",
      commitmentId: null,
    });
  }

  if (changes.length === 0) {
    changes.push(
      change({
        kind: "note",
        title: "No schedule change needed",
        reason: "The brain dump did not name a tiredness level, a subject to fit in, or a test. Add a little more detail and preview again.",
      }),
    );
  }

  return {
    title: "Brain dump preview",
    summary: tiredness
      ? `Parsed tiredness as ${tiredness}. Review each proposed change before applying.`
      : "Parsed the brain dump into schedule proposals. Review each change before applying.",
    changes,
    tiredness,
  };
}

function subjectLabel(subject: string): string {
  const map: Record<string, string> = {
    math: "Math HL",
    physics: "Physics",
    cs: "CS",
    sat: "SAT",
    ieo: "IEO",
    econ: "Econ",
    korean: "Korean",
    french: "French",
    english: "English",
    schoolfind: "SchoolFind360",
  };
  return map[subject] ?? subject;
}

function nextWeekday(from: string, weekday: number): string {
  let date = addDays(from, 1);
  for (let i = 0; i < 8; i++) {
    if (istParts(`${date}T12:00:00+05:30`).weekday === weekday) return date;
    date = addDays(date, 1);
  }
  return addDays(from, 3);
}

export function planFixWeek(input: { blocks: Block[]; today: string }): { title: string; summary: string; changes: PlanChange[] } {
  const blocks = cloneBlocks(input.blocks);
  const changes: PlanChange[] = [];
  const monday = mondayOf(input.today);
  const dates = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  for (const date of dates) {
    const list = dayBlocks(blocks, date);
    for (const block of list) {
      if (block.pinned || isProtectedCommitment(block.summary)) continue;
      const startMin = istMinutes(block.start);
      const col = columnDateFor(block.start);
      if (col === date && startMin < DAY_START && istParts(block.start).hour >= 7) continue;
      if (istParts(block.start).hour < 7 && istParts(block.start).hour >= 1) {
        const duration = durationMinutes(block.start, block.end);
        const slot = findOpenSlot(blocks, date, duration, new Set([block.id]));
        if (slot) {
          changes.push(
            change({
              kind: "move",
              blockId: block.id,
              title: block.summary,
              reason: "Fix my week: this unlocked block starts before 07:00, so it moves to the first open slot at or after 07:00.",
              before: snap(block),
              after: { ...snap(block), start: slot.start, end: slot.end },
            }),
          );
          block.start = slot.start;
          block.end = slot.end;
        }
      }
    }
    const refreshed = dayBlocks(blocks, date);
    for (let i = 0; i < refreshed.length - 1; i++) {
      const a = refreshed[i];
      const b = refreshed[i + 1];
      if (overlaps(a.start, a.end, b.start, b.end) && !a.pinned && !isProtectedCommitment(a.summary)) {
        const duration = durationMinutes(a.start, a.end);
        const slot = findOpenSlot(blocks, date, duration, new Set([a.id])) ?? findOpenSlot(blocks, addDays(date, 1), duration, new Set([a.id]));
        if (slot) {
          changes.push(
            change({
              kind: "move",
              blockId: a.id,
              title: a.summary,
              reason: `Fix my week: this block overlaps ${b.summary}, so it moves to an open slot.`,
              before: snap(a),
              after: { ...snap(a), start: slot.start, end: slot.end },
            }),
          );
          a.start = slot.start;
          a.end = slot.end;
        }
      }
    }
  }
  changes.push(...proposeLateNightMoves(blocks, input.today));
  if (changes.length === 0) {
    changes.push(
      change({
        kind: "note",
        title: "Week already fits the rules",
        reason: "No unlocked overlaps and no study blocks before 07:00. Pinned exams, tuition, teaching, and Jhanvi stay where they are.",
      }),
    );
  }
  return {
    title: "Fix my week",
    summary: "Proposed repairs keep pinned blocks still, start no earlier than 07:00, wrap up by 22:45, and leave Sunday rest alone.",
    changes,
  };
}

function runsPastWrap(block: Block, today: string, weekEnd: string): boolean {
  const date = columnDateFor(block.start);
  if (date < today || date > weekEnd) return false;
  const endMin = istMinutes(block.end);
  return endMin > WRAP_END || (istParts(block.end).date !== date && endMin < 7 * 60);
}

export function proposeLateNightMoves(blocks: Block[], today: string): PlanChange[] {
  const weekEnd = addDays(mondayOf(today), 6);
  const working = cloneBlocks(blocks);
  const changes: PlanChange[] = [];
  for (const block of working) {
    if (!runsPastWrap(block, today, weekEnd)) continue;
    if (block.pinned || block.completed || isProtectedCommitment(block.summary)) {
      changes.push(
        change({
          kind: "note",
          blockId: block.id,
          title: block.summary,
          reason: "Sleep guardrail: this pinned block runs past 22:45. Unpin it if you want a daytime move. Study still never starts before 07:00.",
          before: snap(block),
        }),
      );
      continue;
    }
    const duration = durationMinutes(block.start, block.end);
    const date = columnDateFor(block.start);
    let slot = findOpenSlot(working, date, duration, new Set([block.id]));
    for (let offset = 1; !slot && offset <= 6; offset++) {
      const next = addDays(date, offset);
      if (next > weekEnd) break;
      slot = findOpenSlot(working, next, duration, new Set([block.id]));
    }
    if (!slot) {
      changes.push(
        change({
          kind: "note",
          blockId: block.id,
          title: block.summary,
          reason: "Sleep guardrail: this block runs past 22:45, and no open daytime slot was free this week.",
          before: snap(block),
        }),
      );
      continue;
    }
    changes.push(
      change({
        kind: "move",
        blockId: block.id,
        title: block.summary,
        reason: "Sleep guardrail: this block ran past the 22:45 wrap-up, so it moves to an open daytime slot. Study still never starts before 07:00.",
        before: snap(block),
        after: { ...snap(block), start: slot.start, end: slot.end },
      }),
    );
    block.start = slot.start;
    block.end = slot.end;
  }
  return changes;
}

export function lateNightFlags(blocks: Block[], today: string): PlanChange[] {
  const weekEnd = addDays(mondayOf(today), 6);
  return blocks
    .filter((block) => {
      const date = columnDateFor(block.start);
      if (date < today || date > weekEnd) return false;
      const endMin = istMinutes(block.end);
      const endsAfterWrap = endMin > WRAP_END || (istParts(block.end).date !== date && endMin < 7 * 60);
      return endsAfterWrap;
    })
    .map((block) =>
      change({
        kind: "note",
        blockId: block.id,
        title: block.summary,
        reason: `Sleep guardrail: this block runs past the 22:45 wrap-up. Protect 7.5 hours of sleep and a 06:15 wake. Auto-scheduling still never starts before 07:00.`,
        before: snap(block),
        included: true,
      }),
    );
}

export function planMathRepair(input: { blocks: Block[]; today: string; scoreLabel: string }): {
  title: string;
  summary: string;
  changes: PlanChange[];
} {
  const monday = mondayOf(input.today);
  const friday = addDays(monday, 4);
  const saturday = addDays(monday, 5);
  const changes: PlanChange[] = [];
  for (const block of input.blocks) {
    const date = columnDateFor(block.start);
    if (date !== friday && date !== saturday) continue;
    const saturdayMorning = date === saturday && istMinutes(block.start) < 12 * 60;
    if (block.pinned || block.completed || isProtectedCommitment(block.summary) || isRest(block.summary) || saturdayMorning) {
      changes.push(
        change({
          kind: "keep",
          blockId: block.id,
          title: block.summary,
          reason: saturdayMorning
            ? "Math HL repair leaves Saturday morning for the pinned teaching block and does not convert it."
            : "Math HL repair leaves pinned, completed, exam, tuition, teaching, Jhanvi, and rest blocks in place.",
          before: snap(block),
          after: snap(block),
        }),
      );
      continue;
    }
    changes.push(
      change({
        kind: "replace",
        blockId: block.id,
        title: block.summary,
        reason: `Math AA HL scored ${input.scoreLabel}, under 50%. Convert this unlocked ${date === friday ? "Friday" : "Saturday afternoon or evening"} slot into Math HL repair.`,
        before: snap(block),
        after: {
          start: block.start,
          end: block.end,
          summary: "Math HL: Repair block",
          description: `Repair after ${input.scoreLabel}. Redo missed methods, update the error log, and finish with a short 25-mark style check. Original session: ${block.summary}.`,
          colorId: "4",
        },
      }),
    );
  }
  if (!changes.some((c) => c.kind === "replace")) {
    changes.push(
      change({
        kind: "note",
        title: "No unlocked Friday or Saturday slots",
        reason: "Every Friday and Saturday activity this week is pinned, completed, or protected, so nothing was converted.",
      }),
    );
  }
  changes.push(...proposeLateNightMoves(input.blocks, input.today));
  return {
    title: "Math HL repair",
    summary: `Math AA HL is ${input.scoreLabel}, under 50%. Unlocked Friday slots and Saturday afternoon or evening slots become Math HL repair blocks. Saturday 08:00–12:00 teaching stays pinned.`,
    changes,
  };
}

function isRest(summary: string): boolean {
  return /^rest:/i.test(summary.trim());
}

export function planAdaptScores(input: {
  blocks: Block[];
  commitments: Commitment[];
  scores: TestScore[];
  today: string;
}): { title: string; summary: string; changes: PlanChange[] } {
  const blocks = cloneBlocks(input.blocks);
  const changes: PlanChange[] = [];
  const latest = new Map<string, TestScore>();
  for (const score of input.scores) latest.set(score.subject, score);

  const weak: { subject: string; score: TestScore; target: number }[] = [];
  for (const [subject, score] of latest) {
    const target = SCORE_TARGETS[subject];
    if (!target) continue;
    if (score.score < target.target) weak.push({ subject, score, target: target.target });
  }
  weak.sort((a, b) => a.score.score / a.score.maxScore - b.score.score / b.score.maxScore);

  if (weak.length === 0) {
    return {
      title: "Adapt study plan",
      summary: "Logged scores are at or above target, so no extra study blocks are proposed.",
      changes: [
        change({
          kind: "note",
          title: "Scores are on target",
          reason: "Adapt Study Plan only boosts subjects whose latest score is below the Yonsei target.",
        }),
      ],
    };
  }

  for (const item of weak.slice(0, 3)) {
    const key = subjectKey(item.subject);
    const upcoming = input.commitments.find((c) => c.kind === "test" && c.active && c.onDate && c.onDate >= input.today && subjectKey(c.subject || c.title) === key);
    const horizon = upcoming?.onDate ?? addDays(input.today, 6);
    let placed = false;
    for (let date = input.today; date <= horizon; date = addDays(date, 1)) {
      const existing = dayBlocks(blocks, date).find((b) => subjectKey(b.summary) === key && !b.pinned && !b.completed);
      if (existing) {
        const duration = durationMinutes(existing.start, existing.end);
        const grown = Math.min(duration + 30, duration + 45);
        const newEnd = new Date(new Date(existing.start).getTime() + grown * 60000).toISOString();
        if (!occupies(blocks, existing.start, newEnd, new Set([existing.id])) && istMinutes(newEnd) <= WRAP_END + 24 * 60) {
          changes.push(
            change({
              kind: "resize",
              blockId: existing.id,
              title: existing.summary,
              reason: `${item.subject} is ${item.score.score}/${item.score.maxScore}, below the target of ${item.target}. Lengthen this unlocked block by 30 minutes${item.score.weakTopics ? ` and focus on ${item.score.weakTopics}` : ""}.`,
              before: snap(existing),
              after: {
                ...snap(existing),
                end: newEnd,
                description: `${existing.description}\nWeak topics: ${item.score.weakTopics || "review the latest mistakes"}`.trim(),
              },
            }),
          );
          existing.end = newEnd;
          placed = true;
          break;
        }
      }
      const slot = findOpenSlot(blocks, date, 60, new Set(), date === input.today ? earliestMinute(date, input.today, new Date()) : DAY_START);
      if (!slot) continue;
      const summary = `${labelForScore(item.subject)}: Weak-topic practice`;
      changes.push(
        change({
          kind: "add",
          title: summary,
          reason: `${item.subject} scored ${item.score.score}/${item.score.maxScore}, below ${item.target}. Add a 60-minute practice block before ${horizon}${item.score.weakTopics ? ` on ${item.score.weakTopics}` : ""}. Pinned blocks stay put.`,
          after: {
            start: slot.start,
            end: slot.end,
            summary,
            description: `Adaptive practice after the logged score. Weak topics: ${item.score.weakTopics || "latest mistakes"}.`,
            colorId: key === "math" || key === "ieo" ? "4" : key === "physics" || key === "cs" || key === "sat" ? "6" : "8",
          },
        }),
      );
      blocks.push({
        id: newId("tmp"),
        googleEventId: null,
        summary,
        description: "",
        start: slot.start,
        end: slot.end,
        colorId: "4",
        pinned: false,
        completed: false,
        source: "ai",
        commitmentId: null,
      });
      placed = true;
      break;
    }
    if (!placed) {
      changes.push(
        change({
          kind: "note",
          title: item.subject,
          reason: "No open slot before the next test that respects pinned blocks, 07:00, and Sunday rest.",
        }),
      );
    }
  }

  return {
    title: "Adapt study plan",
    summary: `Boosting ${weak.map((w) => w.subject).join(", ")} because the latest scores sit below target.`,
    changes,
  };
}

function labelForScore(subject: string): string {
  if (subject.startsWith("Math")) return "Math HL";
  if (subject.startsWith("Physics")) return "Physics";
  if (subject.startsWith("CS")) return "CS";
  if (subject.startsWith("Econ")) return "Econ";
  if (subject.startsWith("English")) return "English";
  if (subject.startsWith("French")) return "French";
  return subject;
}

export function applyPreviewToBlocks(blocks: Block[], changes: PlanChange[]): Block[] {
  const next = cloneBlocks(blocks);
  for (const item of changes) {
    if (!item.included) continue;
    if (item.kind === "add" && item.after) {
      next.push({
        id: newId("ai"),
        googleEventId: null,
        summary: item.after.summary,
        description: item.after.description ?? "",
        start: item.after.start,
        end: item.after.end,
        colorId: item.after.colorId ?? null,
        pinned: false,
        completed: false,
        source: item.after.description?.startsWith("College suggestion") ? "college" : "ai",
        commitmentId: null,
      });
    }
    if (!item.blockId || !item.after) continue;
    const block = next.find((b) => b.id === item.blockId);
    if (!block || block.pinned) continue;
    block.start = item.after.start;
    block.end = item.after.end;
    block.summary = item.after.summary;
    if (item.after.description !== undefined) block.description = item.after.description;
    if (item.after.colorId !== undefined) block.colorId = item.after.colorId;
  }
  return next;
}

export function detectTiredness(text: string): Tiredness | null {
  const t = text.toLowerCase();
  if (/(exhaust|really tired|very tired|drained)/.test(t)) return "high";
  if (/(tired|low energy)/.test(t)) return "medium";
  return null;
}

export function planSlotActivity(input: {
  blocks: Block[];
  today: string;
  now: Date;
  title: string;
  duration: number;
  description: string;
  colorId: string;
}): { title: string; summary: string; changes: PlanChange[] } {
  const duration = Math.max(15, Math.min(120, input.duration));
  let slot: { start: string; end: string } | null = null;
  let date = input.today;
  for (let i = 0; i < 14 && !slot; i++) {
    const earliest = i === 0 ? earliestMinute(date, input.today, input.now) : DAY_START;
    slot = findOpenSlot(input.blocks, date, duration, new Set(), earliest);
    if (!slot) date = addDays(date, 1);
  }
  if (!slot) {
    return {
      title: "Schedule this block",
      summary: "No open slot stayed inside 07:00–22:45 without touching a pinned block or Sunday rest.",
      changes: [],
    };
  }
  return {
    title: "Schedule this block",
    summary: `Proposed ${duration} minutes for “${input.title}”. Pinned blocks, Saturday teaching, and the 22:45 wrap-up stay protected.`,
    changes: [
      change({
        kind: "add",
        title: input.title,
        reason: "Placed in the next open slot that respects pinned commitments and sleep.",
        after: {
          start: slot.start,
          end: slot.end,
          summary: input.title,
          description: input.description,
          colorId: input.colorId,
        },
      }),
    ],
  };
}

export function todayIst(now = new Date()): string {
  return istDate(now);
}
