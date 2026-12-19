import { sql } from "./db";
import {
  getSettings,
  insertBlock,
  insertDeadline,
  listBlocks,
  listCommitments,
  updateBlock,
  upsertCommitment,
  upsertSettings,
} from "./repo";
import { DEADLINE_SEED } from "./seed-content";
import { INBOXIA_SESSIONS } from "./hub-content";
import { listInboxia, upsertInboxia } from "./hub-repo";
import { addDays, atIst, columnDateFor, durationMinutes, istMinutes, istParts } from "./time";
import type { Block, Scope } from "./types";

export const CAS_SATURDAYS = ["2026-12-05", "2026-12-12", "2026-12-19", "2026-12-26", "2027-01-02"];
export const HUB_DATES = Array.from({ length: 31 }, (_, i) => addDays("2026-12-04", i));

const CAS_TITLE = "CAS Teaching: Financial Literacy (2 Schools)";
const FELLOW_TITLE = "Social Impact Fellowship: Orientation";
const DAY_START = 7 * 60;
const WRAP_END = 22 * 60 + 45;

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return new Date(aStart) < new Date(bEnd) && new Date(bStart) < new Date(aEnd);
}

function sundayRest(date: string) {
  if (istParts(`${date}T12:00:00+05:30`).weekday !== 0) return null;
  return { start: atIst(date, 13 * 60), end: atIst(date, WRAP_END) };
}

function tightSlot(
  blocks: Block[],
  date: string,
  duration: number,
  ignore: Set<string>,
  earliestMin = DAY_START,
): { start: string; end: string } | null {
  const rest = sundayRest(date);
  for (let startMin = Math.max(DAY_START, earliestMin); startMin + duration <= WRAP_END; startMin += 15) {
    const start = atIst(date, startMin);
    const end = atIst(date, startMin + duration);
    if (rest && overlaps(start, end, rest.start, rest.end)) continue;
    const clash = blocks.some((block) => !ignore.has(block.id) && overlaps(start, end, block.start, block.end));
    if (!clash) return { start, end };
  }
  return null;
}

async function relocateOverlaps(scope: Scope, anchor: Block) {
  let blocks = await listBlocks(scope);
  const movers = blocks
    .filter((block) => block.id !== anchor.id && !block.pinned && !block.completed && overlaps(block.start, block.end, anchor.start, anchor.end))
    .sort((a, b) => durationMinutes(b.start, b.end) - durationMinutes(a.start, a.end));
  for (const block of movers) {
    blocks = await listBlocks(scope);
    const duration = durationMinutes(block.start, block.end);
    const date = columnDateFor(block.start);
    const ignore = new Set([block.id]);
    const afterAnchor = Math.max(DAY_START, istMinutes(anchor.end));
    let slot =
      tightSlot(blocks, date, duration, ignore, afterAnchor) ??
      tightSlot(blocks, date, duration, ignore);
    for (const next of HUB_DATES) {
      if (slot || next <= date) continue;
      slot = tightSlot(blocks, next, duration, ignore);
    }
    if (!slot) continue;
    await updateBlock(scope, { ...block, start: slot.start, end: slot.end });
  }
}

async function ensureBlock(scope: Scope, block: Block) {
  const blocks = await listBlocks(scope);
  const existing = blocks.find((item) => item.id === block.id);
  if (existing) {
    if (!existing.pinned || existing.summary !== block.summary || existing.description !== block.description || existing.source !== block.source) {
      await updateBlock(scope, { ...existing, summary: block.summary, description: block.description, pinned: true, start: block.start, end: block.end, source: block.source });
    }
    return block;
  }
  await insertBlock(scope, block);
  return block;
}

async function refreshDeadlines(scope: Scope) {
  for (const deadline of DEADLINE_SEED) {
    await insertDeadline(scope, deadline).catch(() => undefined);
    await sql(
      `update deadlines set title=$4, due_label=$5, due_on=$6, category=$7, notes=$8
       where owner_sub=$1 and stage=$2 and id=$3`,
      [scope.sub, scope.stage, deadline.id, deadline.title, deadline.dueLabel, deadline.dueOn, deadline.category, deadline.notes],
    );
  }
}

export async function ensureHubBlocks(scope: Scope) {
  const settings = await getSettings(scope);
  if (!settings || settings.display_name === "Sunitha" || settings.display_name === "Yanny") {
    await upsertSettings(scope, "Jhanvi", Boolean(settings?.seeded_at));
  }

  await refreshDeadlines(scope);

  const commitments = await listCommitments(scope);
  const cas = commitments.find((item) => item.id === "c-cas");
  await upsertCommitment(scope, {
    id: "c-cas",
    kind: "recurring",
    title: CAS_TITLE,
    subject: "CAS",
    weekday: 6,
    startTime: "08:00",
    endTime: "12:00",
    onDate: null,
    heavy: false,
    placeOnCalendar: true,
    active: cas?.active ?? true,
    notes: "Saturday 08:00–12:00 IST. 1 Government school + 1 Public school, Grades 5–7. Pinned.",
  });
  const fellow = commitments.find((item) => item.id === "c-fellow");
  await upsertCommitment(scope, {
    id: "c-fellow",
    kind: "oneoff",
    title: FELLOW_TITLE,
    subject: "",
    weekday: null,
    startTime: "11:00",
    endTime: "12:00",
    onDate: "2026-12-20",
    heavy: false,
    placeOnCalendar: true,
    active: fellow?.active ?? true,
    notes: "Sunday 20 Dec, 11:00 IST. Pinned Inboxia event. Zoom link & passcode in email.",
  });

  for (const date of CAS_SATURDAYS) {
    const block = await ensureBlock(scope, {
      id: `cas_${date}`,
      googleEventId: null,
      summary: CAS_TITLE,
      description: "Financial literacy teaching at 1 Government school and 1 Public school, Grades 5–7. Log sessions, student count, the 10-question pre/post lift, and stamped letters.",
      start: atIst(date, 8 * 60),
      end: atIst(date, 12 * 60),
      colorId: "8",
      pinned: true,
      completed: false,
      source: "commitment",
      commitmentId: "c-cas",
    });
    await relocateOverlaps(scope, block);
  }

  const fellowship = await ensureBlock(scope, {
    id: "fellow_2026-12-20",
    googleEventId: null,
    summary: FELLOW_TITLE,
    description: "Optional Social Impact Fellowship orientation. Economics track, about 20 hours self-paced from 20 Dec to 17 Jan. Zoom link & passcode in email.",
    start: atIst("2026-12-20", 11 * 60),
    end: atIst("2026-12-20", 12 * 60),
    colorId: "8",
    pinned: true,
    completed: false,
    source: "inboxia",
    commitmentId: "c-fellow",
  });
  await relocateOverlaps(scope, fellowship);
  await ensureInboxiaSessions(scope);

  for (const date of ["2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27", "2027-01-03", "2027-01-10", "2027-01-17", ...HUB_DATES]) {
    if (istParts(`${date}T12:00:00+05:30`).weekday !== 0) continue;
    const blocks = await listBlocks(scope);
    const existingRest = blocks.find((block) => columnDateFor(block.start) === date && /^rest:/i.test(block.summary));
    const rest = existingRest
      ? existingRest
      : await ensureBlock(scope, {
          id: `rest_${date}`,
          googleEventId: null,
          summary: "Rest: Half-day off",
          description: "Sunday rest from 13:00 to 22:45 IST. No study in this window.",
          start: atIst(date, 13 * 60),
          end: atIst(date, 22 * 60 + 45),
          colorId: null,
          pinned: true,
          completed: false,
          source: "commitment",
          commitmentId: "c-rest",
        });
    if (!rest.pinned) await updateBlock(scope, { ...rest, pinned: true });
    await relocateOverlaps(scope, { ...rest, pinned: true, start: atIst(date, 13 * 60), end: atIst(date, 22 * 60 + 45) });
  }

  for (const date of HUB_DATES) {
    let blocks = await listBlocks(scope);
    const day = blocks.filter((block) => columnDateFor(block.start) === date);
    const hasKorean = day.some((block) => /korean|topik/i.test(block.summary) && !/mock reminder/i.test(block.summary));
    if (!hasKorean && !blocks.some((block) => block.id === `korean_${date}`)) {
      const slot = tightSlot(blocks, date, 30, new Set(), 20 * 60) ?? tightSlot(blocks, date, 30, new Set());
      if (slot) {
        await insertBlock(scope, {
          id: `korean_${date}`,
          googleEventId: null,
          summary: "Korean: TOPIK vocab and grammar",
          description: "Daily 30-minute Korean block. TOPIK Level 4 target, exam 11 Jul 2027.",
          start: slot.start,
          end: slot.end,
          colorId: "8",
          pinned: false,
          completed: false,
          source: "topik",
          commitmentId: null,
        });
      }
    }
    const weekday = istParts(`${date}T12:00:00+05:30`).weekday;
    if (weekday === 4 || weekday === 0) {
      blocks = await listBlocks(scope);
      const hasMock = blocks.some((block) => block.id === `topik_mock_${date}` || (columnDateFor(block.start) === date && /topik mock|mock reminder/i.test(block.summary)));
      if (!hasMock) {
        const slot = tightSlot(blocks, date, 30, new Set(), 18 * 60) ?? tightSlot(blocks, date, 30, new Set());
        if (slot) {
          await insertBlock(scope, {
            id: `topik_mock_${date}`,
            googleEventId: null,
            summary: weekday === 4 ? "TOPIK: Thursday mock reminder" : "TOPIK: Sunday mock reminder",
            description: "Short TOPIK mock check-in. Full TOPIK I mock unlocks at 40 words, 8 grammar points, and 24 sentences.",
            start: slot.start,
            end: slot.end,
            colorId: "8",
            pinned: false,
            completed: false,
            source: "topik",
            commitmentId: null,
          });
        }
      }
    }
  }
}

async function ensureInboxiaSessions(scope: Scope) {
  const existing = await listInboxia(scope);
  for (const session of INBOXIA_SESSIONS) {
    const blockId = session.kind === "session" ? (session.id === "inb-fellow-orient" ? "fellow_2026-12-20" : `inboxia_${session.id}`) : null;
    if (session.kind === "session" && session.startMin != null && session.endMin != null) {
      const block = await ensureBlock(scope, {
        id: blockId!,
        googleEventId: null,
        summary: session.title,
        description: session.note,
        start: atIst(session.date, session.startMin),
        end: atIst(session.date, session.endMin),
        colorId: "8",
        pinned: true,
        completed: false,
        source: "inboxia",
        commitmentId: null,
      });
      await relocateOverlaps(scope, block);
    }
    const prior = existing.find((item) => item.id === session.id);
    await upsertInboxia(scope, {
      id: session.id,
      title: session.title,
      start: session.startMin == null ? null : atIst(session.date, session.startMin),
      end: session.endMin == null ? null : atIst(session.date, session.endMin),
      dueOn: session.date,
      kind: session.kind,
      emailNote: prior?.emailNote || session.note,
      blockId,
    });
  }
}
