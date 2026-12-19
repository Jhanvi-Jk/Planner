import events from "../../data/events.json";
import { newId } from "./ids";
import {
  CHECKLIST_SEED,
  COMMITMENT_SEED,
  DEADLINE_SEED,
  JHANVI_MONDAYS,
} from "./seed-content";
import { shouldAutoPin } from "./subjects";
import {
  deleteAllBlocks,
  getSettings,
  insertBlock,
  insertChecklist,
  insertDeadline,
  insertScore,
  insertTask,
  listBlocks,
  upsertCommitment,
  upsertSettings,
  upsertTop3,
} from "./repo";
import type { Block, Scope } from "./types";

type SeedEvent = {
  summary: string;
  start: string;
  end: string;
  description?: string;
  colorId?: string;
};

function toBlock(event: SeedEvent, index: number): Block {
  return {
    id: `seed_${String(index + 1).padStart(3, "0")}`,
    googleEventId: null,
    summary: event.summary,
    description: event.description ?? "",
    start: new Date(event.start).toISOString(),
    end: new Date(event.end).toISOString(),
    colorId: event.colorId ?? null,
    pinned: shouldAutoPin(event.summary),
    completed: false,
    source: "seed",
    commitmentId: null,
  };
}

function jhanviBlocks(): Block[] {
  return JHANVI_MONDAYS.map((date) => ({
    id: `jhanvi_${date}`,
    googleEventId: null,
    summary: "Jhanvi",
    description: "External Monday commitment, 19:30–20:30 IST. Pinned so study blocks stay clear of it.",
    start: new Date(`${date}T19:30:00+05:30`).toISOString(),
    end: new Date(`${date}T20:30:00+05:30`).toISOString(),
    colorId: "8",
    pinned: true,
    completed: false,
    source: "commitment",
    commitmentId: "c-jhanvi",
  }));
}

export async function seedCalendar(scope: Scope) {
  await deleteAllBlocks(scope);
  const seeded = (events as SeedEvent[]).map(toBlock);
  for (const block of [...seeded, ...jhanviBlocks()]) {
    await insertBlock(scope, block);
  }
}

async function ensureBaselineScores(scope: Scope) {
  const scores = await import("./repo").then((m) => m.listScores(scope));
  const scored = new Set(scores.map((item) => item.subject));
  const baseline = [
    { id: "score_math_midterm", subject: "Math AA HL", score: 23, maxScore: 50, takenOn: "2026-12-12", weakTopics: "Functions, missed-class topics, exam timing" },
    { id: "score_econ_baseline", subject: "Econ HL", score: 87, maxScore: 100, takenOn: "2026-12-12", weakTopics: "" },
    { id: "score_physics_baseline", subject: "Physics HL", score: 87, maxScore: 100, takenOn: "2026-12-12", weakTopics: "" },
    { id: "score_cs_baseline", subject: "CS SL", score: 90, maxScore: 100, takenOn: "2026-12-12", weakTopics: "" },
    { id: "score_english_baseline", subject: "English SL", score: 82, maxScore: 100, takenOn: "2026-12-12", weakTopics: "" },
    { id: "score_french_baseline", subject: "French ab initio", score: 80, maxScore: 100, takenOn: "2026-12-12", weakTopics: "" },
  ];
  for (const row of baseline) {
    if (!scored.has(row.subject)) await insertScore(scope, row);
  }
}

export async function ensureSeeded(scope: Scope) {
  const { ensureCollegeGuidance } = await import("./college");
  const { ensureHubBlocks } = await import("./hub");
  await ensureCollegeGuidance(scope);
  const settings = await getSettings(scope);
  const blocks = await listBlocks(scope);
  if (settings?.seeded_at && blocks.length > 0) {
    await ensureHubBlocks(scope);
    const { ensureHubRecords } = await import("./hub-seed");
    await ensureHubRecords(scope);
    await ensureBaselineScores(scope);
    return;
  }

  await upsertSettings(scope, settings?.display_name && settings.display_name !== "Sunitha" ? settings.display_name : "Jhanvi", true);
  if (blocks.length === 0) await seedCalendar(scope);

  for (const item of CHECKLIST_SEED) {
    await insertChecklist(scope, {
      id: `chk_${item.projectId}_${item.text.slice(0, 12).replace(/\W+/g, "")}`,
      projectId: item.projectId,
      text: item.text,
      done: item.done,
      sortOrder: CHECKLIST_SEED.filter((c) => c.projectId === item.projectId).indexOf(item),
    }).catch(() => undefined);
  }
  for (const deadline of DEADLINE_SEED) {
    await insertDeadline(scope, deadline).catch(() => undefined);
  }
  await ensureCollegeGuidance(scope);
  for (const commitment of COMMITMENT_SEED) {
    await upsertCommitment(scope, { ...commitment, active: true });
  }
  await ensureHubBlocks(scope);
  const { ensureHubRecords } = await import("./hub-seed");
  await ensureHubRecords(scope);

  await ensureBaselineScores(scope);

  const top = await import("./repo").then((m) => m.listTop3(scope, "2026-12-19"));
  if (top.length === 0) {
    const items = [
      "Finish IEO Mock 1 review notes",
      "Sit SAT practice test 1",
      "Write fiscal paper literature notes",
    ];
    for (const [index, text] of items.entries()) {
      await upsertTop3(scope, {
        id: `top3_2026-12-19_${index + 1}`,
        day: "2026-12-19",
        position: index + 1,
        text,
        done: false,
      });
    }
  }

  const tasks = await import("./repo").then((m) => m.listTasks(scope));
  if (tasks.length === 0) {
    for (const text of ["Log IEO Mock 1 misses", "Pack TI-Nspire for the SAT diagnostic", "Note fiscal paper source gaps"]) {
      await insertTask(scope, {
        id: newId("task"),
        text,
        done: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
      });
    }
  }
}
