import { bad, json, requireViewer, scopeOf } from "./auth";
import { newId } from "./ids";
import { bengaluruWeather } from "./weather";
import { ensureSeeded, seedCalendar } from "./seed";
import { replaceCommitmentBlocks } from "./place-commitments";
import { rememberUndo, restoreLatestUndo } from "./snapshot";
import {
  applyPreviewToBlocks,
  proposeLateNightMoves,
  planAdaptScores,
  planBrainDump,
  planFixWeek,
  planMathRepair,
  planSlotActivity,
  planTiredness,
} from "./scheduler";
import {
  beginGoogleAuth,
  disconnectGoogle,
  finishGoogleAuth,
  googleStatus,
  pullGoogle,
  pushBlock,
  deleteGoogleEvent,
} from "./google";
import {
  deleteBlock,
  deleteCommitment,
  deleteScore,
  deleteTask,
  getPreview,
  insertBlock,
  insertScore,
  insertTask,
  listBlocks,
  listChecklist,
  listCommitments,
  listDeadlines,
  listScores,
  listTasks,
  listTop3,
  logTiredness,
  savePreview,
  setChecklistDone,
  setDeadlineStatus,
  setDisplayName,
  setProfileScore,
  updateBlock,
  updateTask,
  upsertCommitment,
  upsertTop3,
  getSettings,
  getRhythm,
  rhythmStreak,
  saveRhythm,
} from "./repo";
import { MILESTONES, QUICK_LINKS, TARGETS } from "./seed-content";
import { buildNudges, collegeBoost, collegeProfile, latestMathUnderHalf } from "./college";
import { CORE_NARRATIVE, DIVISION_LOCK, PAUSED_GUARDRAILS, PILLARS, SCALE_PROOF, SLEEP_GUARDRAIL, WHY_KOREA } from "./college-content";
import { listPillarSteps, listProofs, setPillarStepDone, updateProof } from "./repo";
import { optionalBrainHints } from "./llm";
import { istDate, istParts, atIst } from "./time";
import { safeHttpUrl, redactMeetingSecrets } from "./safe-url";
import { firstReviewOn, gradeReview, type MemoryReview } from "./memory";
import { COLLEGE_SUGGESTIONS } from "./hub-content";
import { COMPETITIONS, COMPETITION_STATUSES } from "./competitions";
import {
  deleteAssignment,
  deleteResource,
  deleteReview,
  deleteSidebarTodo,
  deleteSticky,
  getCollegeNotes,
  listCompetitionStatus,
  saveCompetitionStatus,
  getTheme,
  getTopikProgress,
  insertResource,
  insertReview,
  insertSidebarTodo,
  listAssignments,
  listErrors,
  listInboxia,
  listResources,
  listReviews,
  listSidebarTodos,
  listStickies,
  listTopics,
  saveCollegeNotes,
  saveTopikProgress,
  setTheme,
  updateReviewSchedule,
  updateSidebarTodo,
  updateTopic,
  upsertAssignment,
  upsertError,
  upsertInboxia,
  upsertSticky,
} from "./hub-repo";
import type { Block, Commitment, PlanChange, PlanPreview, Scope, Tiredness } from "./types";

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (!text) return {};
  if (text.length > 40000) throw new Error("Request is too large.");
  return JSON.parse(text) as Record<string, unknown>;
}

function str(value: unknown, max = 500): string {
  return String(value ?? "").trim().slice(0, max);
}

async function withScope(request: Request): Promise<Scope | Response> {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  const scope = scopeOf(identity);
  await ensureSeeded(scope);
  return scope;
}

async function pushIfPossible(scope: Scope, block: Block) {
  try {
    return await pushBlock(scope, block);
  } catch {
    return block;
  }
}

export async function handleApi(request: Request, path: string[]): Promise<Response> {
  try {
    const route = path.join("/");
    if (route === "google/callback" && request.method === "GET") {
      return googleCallback(request);
    }

    const scope = await withScope(request);
    if (scope instanceof Response) return scope;

    if (route === "bootstrap" && request.method === "GET") return bootstrap(scope);
    if (route === "weather" && request.method === "GET") return json(await bengaluruWeather());
    if (route === "blocks" && request.method === "POST") return createBlock(scope, request);
    if (route === "blocks" && request.method === "PATCH") return patchBlock(scope, request);
    if (route === "blocks" && request.method === "DELETE") return removeBlock(scope, request);
    if (route === "blocks/move" && request.method === "POST") return moveBlock(scope, request);
    if (route === "top3" && request.method === "PUT") return saveTop3(scope, request);
    if (route === "tasks" && request.method === "POST") return addTask(scope, request);
    if (route === "tasks" && request.method === "PATCH") return patchTask(scope, request);
    if (route === "tasks" && request.method === "DELETE") return removeTask(scope, request);
    if (route === "scores" && request.method === "POST") return addScore(scope, request);
    if (route === "scores" && request.method === "DELETE") return removeScore(scope, request);
    if (route === "commitments" && request.method === "POST") return saveCommitment(scope, request);
    if (route === "commitments" && request.method === "DELETE") return removeCommitment(scope, request);
    if (route === "checklist" && request.method === "PATCH") return patchChecklist(scope, request);
    if (route === "deadlines" && request.method === "PATCH") return patchDeadline(scope, request);
    if (route === "profile" && request.method === "PATCH") return patchProfile(scope, request);
    if (route === "pillars/step" && request.method === "PATCH") return patchPillarStep(scope, request);
    if (route === "proofs" && request.method === "PATCH") return patchProof(scope, request);
    if (route === "settings" && request.method === "PATCH") return patchSettings(scope, request);
    if (route === "rhythm" && request.method === "POST") return patchRhythm(scope, request);
    if (route === "theme" && request.method === "PATCH") return patchTheme(scope, request);
    if (route === "sidebar-todos" && request.method === "POST") return addSidebarTodo(scope, request);
    if (route === "sidebar-todos" && request.method === "PATCH") return patchSidebarTodo(scope, request);
    if (route === "sidebar-todos" && request.method === "DELETE") return removeSidebarTodo(scope, request);
    if (route === "errors" && request.method === "POST") return addError(scope, request);
    if (route === "errors" && request.method === "PATCH") return patchError(scope, request);
    if (route === "assignments" && request.method === "POST") return addAssignment(scope, request);
    if (route === "assignments" && request.method === "PATCH") return patchAssignment(scope, request);
    if (route === "assignments" && request.method === "DELETE") return removeAssignment(scope, request);
    if (route === "topics" && request.method === "PATCH") return patchTopic(scope, request);
    if (route === "resources" && request.method === "POST") return addResource(scope, request);
    if (route === "resources" && request.method === "DELETE") return removeResource(scope, request);
    if (route === "reviews" && request.method === "POST") return addReview(scope, request);
    if (route === "reviews" && request.method === "PATCH") return patchReview(scope, request);
    if (route === "reviews" && request.method === "DELETE") return removeReview(scope, request);
    if (route === "stickies" && request.method === "POST") return addSticky(scope, request);
    if (route === "stickies" && request.method === "PATCH") return patchSticky(scope, request);
    if (route === "stickies" && request.method === "DELETE") return removeSticky(scope, request);
    if (route === "topik" && request.method === "PATCH") return patchTopik(scope, request);
    if (route === "college-notes" && request.method === "PATCH") return patchCollegeNotes(scope, request);
    if (route === "competitions" && request.method === "PATCH") return patchCompetition(scope, request);
    if (route === "inboxia/sessions" && request.method === "GET") return json({ sessions: await listInboxia(scope) });
    if (route === "inboxia/sessions" && request.method === "POST") return addInboxiaSession(scope, request);
    if (route === "plan/preview" && request.method === "POST") return previewPlan(scope, request);
    if (route === "plan/apply" && request.method === "POST") return applyPlan(scope, request);
    if (route === "plan/undo" && request.method === "POST") return undoPlan(scope);
    if (route === "calendar/reset" && request.method === "POST") return resetCalendar(scope);
    if (route === "google/status" && request.method === "GET") return json(await googleStatus(scope));
    if (route === "google/start" && request.method === "POST") return startGoogle(scope, request);
    if (route === "google/sync" && request.method === "POST") return syncGoogle(scope);
    if (route === "google/disconnect" && request.method === "POST") {
      await disconnectGoogle(scope);
      return json({ ok: true });
    }
    return bad("Not found", 404);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Something went wrong";
    return bad(message, 500);
  }
}

async function bootstrap(scope: Scope) {
  const settings = await getSettings(scope);
  const now = new Date();
  const today = istDate(now);
  const parts = istParts(now);
  const blocks = await listBlocks(scope);
  const scores = await listScores(scope);
  const steps = await listPillarSteps(scope);
  const proofs = await listProofs(scope);
  return json({
    displayName: settings?.display_name || "Jhanvi",
    theme: await getTheme(scope),
    sidebarTodos: await listSidebarTodos(scope),
    errors: await listErrors(scope),
    assignments: await listAssignments(scope),
    topics: await listTopics(scope),
    resources: await listResources(scope),
    reviews: await listReviews(scope),
    stickies: await listStickies(scope),
    inboxiaSessions: await listInboxia(scope),
    topikProgress: await getTopikProgress(scope),
    collegeNotes: await getCollegeNotes(scope),
    competitionStatus: await listCompetitionStatus(scope),
    suggestions: COLLEGE_SUGGESTIONS,
    readiness: readinessOf(await collegeProfile(scope), proofs),
    today,
    now: now.toISOString(),
    hour: parts.hour,
    blocks,
    top3: await listTop3(scope),
    tasks: await listTasks(scope),
    scores,
    commitments: await listCommitments(scope),
    checklist: await listChecklist(scope),
    deadlines: await listDeadlines(scope),
    profile: await collegeProfile(scope),
    google: await googleStatus(scope),
    milestones: MILESTONES,
    links: QUICK_LINKS,
    targets: TARGETS,
    weather: await bengaluruWeather(),
    rhythm: { ...(await getRhythm(scope, today)), streak: await rhythmStreak(scope, today), sleepTarget: "7.5h" },
    college: {
      narrative: CORE_NARRATIVE,
      whyKorea: WHY_KOREA,
      scales: SCALE_PROOF,
      divisionLock: DIVISION_LOCK,
      paused: PAUSED_GUARDRAILS,
      sleep: SLEEP_GUARDRAIL,
      pillars: PILLARS.map((p) => ({ id: p.id, title: p.title, framing: p.framing })),
      steps,
      proofs,
      nudges: buildNudges({ scores, proofs, blocks, today }),
      boosts: Object.fromEntries(blocks.map((block) => [block.id, collegeBoost(block.summary, steps)])),
    },
  });
}

async function createBlock(scope: Scope, request: Request) {
  const body = await readBody(request);
  const summary = str(body.summary, 180);
  const start = str(body.start, 40);
  const end = str(body.end, 40);
  if (!summary || !start || !end) return bad("Summary, start, and end are required.");
  if (new Date(end) <= new Date(start)) return bad("End must be after start.");
  const block: Block = {
    id: newId("blk"),
    googleEventId: null,
    summary,
    description: str(body.description, 4000),
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
    colorId: body.colorId ? str(body.colorId, 4) : null,
    pinned: Boolean(body.pinned),
    completed: false,
    source: "user",
    commitmentId: null,
  };
  await rememberUndo(scope, "Add block");
  await insertBlock(scope, block);
  const saved = await pushIfPossible(scope, block);
  return json({ block: saved });
}

async function patchBlock(scope: Scope, request: Request) {
  const body = await readBody(request);
  const id = str(body.id, 80);
  const blocks = await listBlocks(scope);
  const block = blocks.find((b) => b.id === id);
  if (!block) return bad("Block not found", 404);
  const next: Block = {
    ...block,
    summary: body.summary !== undefined ? str(body.summary, 180) : block.summary,
    description: body.description !== undefined ? str(body.description, 4000) : block.description,
    start: body.start ? new Date(String(body.start)).toISOString() : block.start,
    end: body.end ? new Date(String(body.end)).toISOString() : block.end,
    colorId: body.colorId !== undefined ? (body.colorId ? str(body.colorId, 4) : null) : block.colorId,
    pinned: body.pinned !== undefined ? Boolean(body.pinned) : block.pinned,
    completed: body.completed !== undefined ? Boolean(body.completed) : block.completed,
  };
  if (new Date(next.end) <= new Date(next.start)) return bad("End must be after start.");
  await rememberUndo(scope, "Edit block");
  await updateBlock(scope, next);
  const saved = await pushIfPossible(scope, next);
  return json({ block: saved });
}

async function removeBlock(scope: Scope, request: Request) {
  const body = await readBody(request);
  const id = str(body.id, 80);
  const block = (await listBlocks(scope)).find((b) => b.id === id);
  if (!block) return bad("Block not found", 404);
  if (block.pinned) return bad("This block is pinned — unpin it first to move or swap");
  await rememberUndo(scope, "Delete block");
  await deleteGoogleEvent(scope, block).catch(() => undefined);
  await deleteBlock(scope, id);
  return json({ ok: true });
}

async function moveBlock(scope: Scope, request: Request) {
  const body = await readBody(request);
  const id = str(body.id, 80);
  const blocks = await listBlocks(scope);
  const dragged = blocks.find((b) => b.id === id);
  if (!dragged) return bad("Block not found", 404);
  const targetId = body.targetId ? str(body.targetId, 80) : "";
  const target = targetId ? blocks.find((b) => b.id === targetId) : null;
  if (dragged.pinned || target?.pinned) {
    return bad("This block is pinned — unpin it first to move or swap");
  }
  await rememberUndo(scope, target ? "Swap blocks" : "Move block");
  if (target && target.id !== dragged.id) {
    const draggedNext = { ...dragged, start: target.start, end: target.end };
    const targetNext = { ...target, start: dragged.start, end: dragged.end };
    await updateBlock(scope, draggedNext);
    await updateBlock(scope, targetNext);
    await pushIfPossible(scope, draggedNext);
    await pushIfPossible(scope, targetNext);
    return json({ action: "swap", blocks: [draggedNext, targetNext] });
  }
  const start = str(body.start, 40);
  const end = str(body.end, 40);
  if (!start || !end) return bad("Drop target is missing.");
  const startIso = new Date(start).toISOString();
  const endIso = new Date(end).toISOString();
  const startHour = istParts(startIso).hour;
  if (startHour < 7 && startHour >= 1) return bad("Study blocks cannot start before 07:00.");
  const clash = blocks.find(
    (b) => b.id !== dragged.id && new Date(b.start) < new Date(endIso) && new Date(startIso) < new Date(b.end),
  );
  if (clash) return bad(`That slot overlaps ${clash.summary}. Drop onto the block to swap, or pick an empty time.`);
  const moved = { ...dragged, start: startIso, end: endIso };
  await updateBlock(scope, moved);
  await pushIfPossible(scope, moved);
  return json({ action: "move", blocks: [moved] });
}

async function saveTop3(scope: Scope, request: Request) {
  const body = await readBody(request);
  const day = str(body.day, 12);
  const items = Array.isArray(body.items) ? body.items.slice(0, 3) : [];
  if (!day) return bad("Day is required.");
  for (const [index, item] of items.entries()) {
    const row = item as Record<string, unknown>;
    await upsertTop3(scope, {
      id: str(row.id, 80) || `top3_${day}_${index + 1}`,
      day,
      position: index + 1,
      text: str(row.text, 180),
      done: Boolean(row.done),
    });
  }
  return json({ top3: await listTop3(scope, day) });
}

async function addTask(scope: Scope, request: Request) {
  const body = await readBody(request);
  const text = str(body.text, 240);
  if (!text) return bad("Task text is required.");
  const task = { id: newId("task"), text, done: false, createdAt: new Date().toISOString(), completedAt: null };
  await insertTask(scope, task);
  return json({ task });
}

async function patchTask(scope: Scope, request: Request) {
  const body = await readBody(request);
  const id = str(body.id, 80);
  const tasks = await listTasks(scope);
  const task = tasks.find((t) => t.id === id);
  if (!task) return bad("Task not found", 404);
  await updateTask(scope, id, body.text !== undefined ? str(body.text, 240) : task.text, body.done !== undefined ? Boolean(body.done) : task.done);
  return json({ ok: true });
}

async function removeTask(scope: Scope, request: Request) {
  const body = await readBody(request);
  await deleteTask(scope, str(body.id, 80));
  return json({ ok: true });
}

async function addScore(scope: Scope, request: Request) {
  const body = await readBody(request);
  const subject = str(body.subject, 80);
  const score = Number(body.score);
  const maxScore = Number(body.maxScore);
  const takenOn = str(body.takenOn, 12);
  if (!subject || !takenOn || !Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) {
    return bad("Subject, score, max score, and date are required.");
  }
  const row = { id: newId("score"), subject, score, maxScore, takenOn, weakTopics: str(body.weakTopics, 400) };
  await insertScore(scope, row);
  const mathRepair = subject === "Math AA HL" && score / maxScore < 0.5;
  return json({ score: row, mathRepair });
}

async function removeScore(scope: Scope, request: Request) {
  const body = await readBody(request);
  await deleteScore(scope, str(body.id, 80));
  return json({ ok: true });
}

async function saveCommitment(scope: Scope, request: Request) {
  const body = await readBody(request);
  const kind = str(body.kind, 20) as Commitment["kind"];
  if (!["recurring", "test", "oneoff"].includes(kind)) return bad("Choose recurring, test, or one-off.");
  const commitment: Commitment = {
    id: str(body.id, 80) || newId("cmt"),
    kind,
    title: str(body.title, 160),
    subject: str(body.subject, 80),
    weekday: body.weekday === null || body.weekday === undefined || body.weekday === "" ? null : Number(body.weekday),
    startTime: body.startTime ? str(body.startTime, 8) : null,
    endTime: body.endTime ? str(body.endTime, 8) : null,
    onDate: body.onDate ? str(body.onDate, 12) : null,
    heavy: Boolean(body.heavy),
    placeOnCalendar: body.placeOnCalendar !== false,
    active: body.active !== false,
    notes: str(body.notes, 500),
  };
  if (!commitment.title) return bad("Title is required.");
  await rememberUndo(scope, "Save commitment");
  await upsertCommitment(scope, commitment);
  await replaceCommitmentBlocks(scope, commitment);
  const placed = (await listBlocks(scope)).filter((b) => b.commitmentId === commitment.id);
  for (const block of placed) await pushIfPossible(scope, block);
  return json({ commitment, blocks: await listBlocks(scope) });
}

async function removeCommitment(scope: Scope, request: Request) {
  const body = await readBody(request);
  await rememberUndo(scope, "Delete commitment");
  await deleteCommitment(scope, str(body.id, 80));
  return json({ ok: true, blocks: await listBlocks(scope) });
}

async function patchChecklist(scope: Scope, request: Request) {
  const body = await readBody(request);
  await setChecklistDone(scope, str(body.id, 80), Boolean(body.done));
  return json({ ok: true });
}

async function patchDeadline(scope: Scope, request: Request) {
  const body = await readBody(request);
  const status = str(body.status, 20);
  if (!["pending", "in_progress", "done", "drafted", "sent", "replied"].includes(status)) return bad("Unknown status.");
  await setDeadlineStatus(scope, str(body.id, 80), status);
  return json({ ok: true });
}

async function patchPillarStep(scope: Scope, request: Request) {
  const body = await readBody(request);
  await setPillarStepDone(scope, str(body.id, 80), Boolean(body.done));
  return json({ ok: true });
}

async function patchProof(scope: Scope, request: Request) {
  const body = await readBody(request);
  await updateProof(scope, str(body.id, 80), str(body.value, 240), Boolean(body.done));
  return json({ ok: true });
}

async function patchProfile(scope: Scope, request: Request) {
  const body = await readBody(request);
  const score = Number(body.score);
  if (!Number.isInteger(score) || score < 1 || score > 10) return bad("Score must be from 1 to 10.");
  await setProfileScore(scope, str(body.area, 80), score);
  return json({ ok: true });
}

async function patchRhythm(scope: Scope, request: Request) {
  const body = await readBody(request);
  const today = istDate();
  const current = await getRhythm(scope, today);
  const glasses = body.glasses === undefined ? current.glasses : Math.max(0, Math.min(16, Number(body.glasses) || 0));
  const liters = body.liters === undefined ? current.liters : Math.max(0, Math.min(8, Number(body.liters) || 0));
  await saveRhythm(scope, today, glasses, Math.round(liters * 100) / 100);
  return json({ glasses, liters, streak: await rhythmStreak(scope, today) });
}

function readinessOf(profile: { score: number }[], proofs: { done: boolean; value: string; kind: string }[]) {
  const average = profile.length ? profile.reduce((sum, row) => sum + row.score, 0) / profile.length : 0;
  const proofDone = proofs.filter((proof) => (proof.kind === "check" ? proof.done : proof.value.trim() !== "")).length;
  const proofShare = proofs.length ? proofDone / proofs.length : 0;
  const percent = Math.round((average / 10) * 70 + proofShare * 30);
  return { average: Math.round(average * 10) / 10, percent, proofDone, proofTotal: proofs.length };
}

async function patchTheme(scope: Scope, request: Request) {
  const body = await readBody(request);
  const theme = str(body.theme, 8) === "dark" ? "dark" : "light";
  await setTheme(scope, theme);
  return json({ theme });
}

async function addSidebarTodo(scope: Scope, request: Request) {
  const body = await readBody(request);
  const text = str(body.text, 180);
  if (!text) return bad("Write a short to-do first.");
  const item = { id: newId("todo"), text, done: false };
  await insertSidebarTodo(scope, item);
  return json({ item });
}

async function patchSidebarTodo(scope: Scope, request: Request) {
  const body = await readBody(request);
  const id = str(body.id, 80);
  const current = (await listSidebarTodos(scope)).find((item) => item.id === id);
  if (!current) return bad("To-do not found", 404);
  await updateSidebarTodo(scope, id, body.text !== undefined ? str(body.text, 180) : current.text, body.done !== undefined ? Boolean(body.done) : current.done);
  return json({ ok: true });
}

async function removeSidebarTodo(scope: Scope, request: Request) {
  const body = await readBody(request);
  await deleteSidebarTodo(scope, str(body.id, 80));
  return json({ ok: true });
}

async function addError(scope: Scope, request: Request) {
  const body = await readBody(request);
  const title = str(body.title, 160);
  if (!title) return bad("Title is required.");
  const href = body.href ? safeHttpUrl(str(body.href, 400)) : null;
  if (body.href && !href) return bad("Use an http or https link.");
  const entry = {
    id: newId("err"),
    title,
    subject: str(body.subject, 80),
    gap: str(body.gap, 400),
    why: str(body.why, 500) || "A clear fix plan makes the gap easier to close.",
    steps: str(body.fixPlan, 800)
      .split("\n")
      .map((text) => text.trim())
      .filter(Boolean)
      .slice(0, 8)
      .map((text, index) => ({ id: `step_${index + 1}`, text, done: false })),
    links: href ? [{ title: str(body.linkTitle, 80) || "Resource", href }] : [],
    durationMin: Math.max(15, Math.min(90, Number(body.durationMin) || 30)),
    status: "open",
    source: "user",
  };
  await upsertError(scope, entry);
  return json({ entry });
}

async function patchError(scope: Scope, request: Request) {
  const body = await readBody(request);
  const current = (await listErrors(scope)).find((item) => item.id === str(body.id, 80));
  if (!current) return bad("Error entry not found", 404);
  const steps = Array.isArray(body.steps) ? (body.steps as typeof current.steps) : current.steps;
  await upsertError(scope, {
    ...current,
    steps,
    status: body.status ? str(body.status, 20) : current.status,
  });
  return json({ ok: true });
}

async function addAssignment(scope: Scope, request: Request) {
  const body = await readBody(request);
  const title = str(body.title, 180);
  if (!title) return bad("Assignment name is required.");
  const link = body.submissionLink ? safeHttpUrl(str(body.submissionLink, 400)) : "";
  if (body.submissionLink && !link) return bad("Use an http or https submission link.");
  const item = {
    id: newId("asg"),
    title,
    subject: str(body.subject, 80),
    dueOn: body.dueOn ? str(body.dueOn, 12) : null,
    priority: ["low", "medium", "high"].includes(str(body.priority, 12)) ? str(body.priority, 12) : "medium",
    status: "not_started",
    subtasks: [],
    submissionLink: link || "",
    durationTag: ["30m", "1h", ""].includes(str(body.durationTag, 8)) ? str(body.durationTag, 8) : "",
    completedAt: null,
  };
  await upsertAssignment(scope, item);
  return json({ item });
}

async function patchAssignment(scope: Scope, request: Request) {
  const body = await readBody(request);
  const current = (await listAssignments(scope)).find((item) => item.id === str(body.id, 80));
  if (!current) return bad("Assignment not found", 404);
  const status = body.status ? str(body.status, 20) : current.status;
  if (!["not_started", "in_progress", "completed"].includes(status)) return bad("Unknown status.");
  const link = body.submissionLink !== undefined ? (str(body.submissionLink, 400) ? safeHttpUrl(str(body.submissionLink, 400)) : "") : current.submissionLink;
  if (body.submissionLink && str(body.submissionLink, 400) && !link) return bad("Use an http or https submission link.");
  await upsertAssignment(scope, {
    ...current,
    title: body.title !== undefined ? str(body.title, 180) : current.title,
    subject: body.subject !== undefined ? str(body.subject, 80) : current.subject,
    dueOn: body.dueOn !== undefined ? (body.dueOn ? str(body.dueOn, 12) : null) : current.dueOn,
    priority: body.priority ? str(body.priority, 12) : current.priority,
    status,
    subtasks: Array.isArray(body.subtasks) ? (body.subtasks as typeof current.subtasks) : current.subtasks,
    submissionLink: link || "",
    durationTag: body.durationTag !== undefined ? str(body.durationTag, 8) : current.durationTag,
    completedAt: status === "completed" ? new Date().toISOString() : null,
  });
  return json({ ok: true });
}

async function removeAssignment(scope: Scope, request: Request) {
  const body = await readBody(request);
  await deleteAssignment(scope, str(body.id, 80));
  return json({ ok: true });
}

async function patchTopic(scope: Scope, request: Request) {
  const body = await readBody(request);
  const current = (await listTopics(scope)).find((item) => item.id === str(body.id, 80));
  if (!current) return bad("Topic not found", 404);
  await updateTopic(
    scope,
    current.id,
    body.done !== undefined ? Boolean(body.done) : current.done,
    body.weak !== undefined ? Boolean(body.weak) : current.weak,
  );
  return json({ ok: true });
}

async function addResource(scope: Scope, request: Request) {
  const body = await readBody(request);
  const href = safeHttpUrl(str(body.href, 400));
  const title = str(body.title, 120);
  const subject = str(body.subject, 80);
  if (!href || !title || !subject) return bad("Subject, title, and an http or https link are required.");
  const resource = { id: newId("res"), subject, title, href };
  await insertResource(scope, resource);
  return json({ resource });
}

async function removeResource(scope: Scope, request: Request) {
  const body = await readBody(request);
  await deleteResource(scope, str(body.id, 80));
  return json({ ok: true });
}

async function addReview(scope: Scope, request: Request) {
  const body = await readBody(request);
  const question = str(body.question, 300);
  const subject = str(body.subject, 80);
  if (!question || !subject) return bad("Subject and question are required.");
  const review: MemoryReview = {
    id: newId("rev"),
    subject,
    topic: str(body.topic, 180),
    question,
    answer: str(body.answer, 600),
    step: 0,
    dueOn: firstReviewOn(istDate()),
  };
  await insertReview(scope, review);
  return json({ review });
}

async function patchReview(scope: Scope, request: Request) {
  const body = await readBody(request);
  if (typeof body.remembered !== "boolean") return bad("Say if you remembered it.");
  const current = (await listReviews(scope)).find((item) => item.id === str(body.id, 80));
  if (!current) return bad("Question not found", 404);
  const today = istDate();
  // A double tap or a second open tab must not move the question twice.
  if (current.dueOn === null || current.dueOn > today) return json({ ok: true });
  const next = gradeReview(current.step, body.remembered, today);
  await updateReviewSchedule(scope, current.id, next.step, next.dueOn);
  return json({ ok: true });
}

async function removeReview(scope: Scope, request: Request) {
  const body = await readBody(request);
  await deleteReview(scope, str(body.id, 80));
  return json({ ok: true });
}

async function addSticky(scope: Scope, request: Request) {
  const body = await readBody(request);
  const text = str(body.text, 280);
  if (!text) return bad("Write a short idea first.");
  const color = ["lavender", "blush", "cream"].includes(str(body.color, 12)) ? str(body.color, 12) : "lavender";
  const note = { id: newId("note"), text, color };
  await upsertSticky(scope, note);
  return json({ note });
}

async function patchSticky(scope: Scope, request: Request) {
  const body = await readBody(request);
  const current = (await listStickies(scope)).find((item) => item.id === str(body.id, 80));
  if (!current) return bad("Note not found", 404);
  await upsertSticky(scope, {
    id: current.id,
    text: body.text !== undefined ? str(body.text, 280) : current.text,
    color: body.color ? str(body.color, 12) : current.color,
  });
  return json({ ok: true });
}

async function removeSticky(scope: Scope, request: Request) {
  const body = await readBody(request);
  await deleteSticky(scope, str(body.id, 80));
  return json({ ok: true });
}

async function patchTopik(scope: Scope, request: Request) {
  const body = await readBody(request);
  const words = Math.max(0, Math.min(200, Number(body.words) || 0));
  const grammar = Math.max(0, Math.min(80, Number(body.grammar) || 0));
  const sentences = Math.max(0, Math.min(120, Number(body.sentences) || 0));
  await saveTopikProgress(scope, words, grammar, sentences);
  return json({ words, grammar, sentences });
}

async function patchCollegeNotes(scope: Scope, request: Request) {
  const body = await readBody(request);
  const current = await getCollegeNotes(scope);
  const statementProgress = body.statementProgress === undefined ? current.statementProgress : Math.max(0, Math.min(100, Number(body.statementProgress) || 0));
  const interviewNotes = body.interviewNotes === undefined ? current.interviewNotes : str(body.interviewNotes, 2000);
  await saveCollegeNotes(scope, statementProgress, interviewNotes);
  return json({ statementProgress, interviewNotes });
}

async function patchCompetition(scope: Scope, request: Request) {
  const body = await readBody(request);
  const id = str(body.id, 80);
  const status = str(body.status, 20);
  if (!COMPETITIONS.some((item) => item.id === id)) return bad("Unknown opportunity.", 404);
  if (!COMPETITION_STATUSES.some((item) => item.id === status)) return bad("Unknown status.");
  await saveCompetitionStatus(scope, id, status);
  return json({ ok: true });
}

async function addInboxiaSession(scope: Scope, request: Request) {
  const body = await readBody(request);
  const emailText = redactMeetingSecrets(str(body.emailText, 4000));
  const title = str(body.title, 160) || emailText.split("\n").map((line) => line.trim()).find(Boolean) || "";
  if (!title) return bad("Add a session title or paste the email.");
  const date = str(body.date, 12) || extractDate(emailText);
  const startTime = str(body.startTime, 8) || extractTime(emailText) || "11:00";
  if (!date) return bad("Add the session date.");
  const [hour, minute] = startTime.split(":").map(Number);
  const startMin = hour * 60 + (minute || 0);
  const duration = Math.max(30, Math.min(180, Number(body.durationMin) || 60));
  const note = redactMeetingSecrets(str(body.emailNote, 500) || emailText.slice(0, 400) || "Zoom link & passcode in email.");
  const id = newId("inb");
  const blockId = `inboxia_${id}`;
  const start = atIst(date, startMin);
  const end = atIst(date, startMin + duration);
  await insertBlock(scope, {
    id: blockId,
    googleEventId: null,
    summary: title,
    description: note.includes("Zoom") ? note : `${note} Zoom link & passcode in email.`.trim(),
    start,
    end,
    colorId: "8",
    pinned: true,
    completed: false,
    source: "inboxia",
    commitmentId: null,
  });
  const session = { id, title, start, end, dueOn: date, kind: "session", emailNote: note, blockId };
  await upsertInboxia(scope, session);
  return json({ session, blocks: await listBlocks(scope) });
}

function extractDate(text: string): string {
  const iso = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];
  const named = text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(20\d{2})\b/i);
  if (!named) return "";
  const months: Record<string, string> = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };
  return `${named[3]}-${months[named[1].slice(0, 3).toLowerCase()]}-${named[2].padStart(2, "0")}`;
}

function extractTime(text: string): string {
  const match = text.match(/\b(\d{1,2}):(\d{2})\b/);
  if (!match) return "";
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

async function patchSettings(scope: Scope, request: Request) {
  const body = await readBody(request);
  const displayName = str(body.displayName, 40);
  if (!displayName) return bad("Display name is required.");
  await setDisplayName(scope, displayName);
  return json({ displayName });
}

async function previewPlan(scope: Scope, request: Request) {
  const body = await readBody(request);
  const kind = str(body.kind, 40);
  const blocks = await listBlocks(scope);
  const commitments = await listCommitments(scope);
  const today = istDate();
  const now = new Date();
  let planned: { title: string; summary: string; changes: PlanChange[] };
  if (kind === "tiredness") {
    const level = str(body.level, 12) as Tiredness;
    if (!["low", "medium", "high"].includes(level)) return bad("Choose low, medium, or high tiredness.");
    await logTiredness(scope, today, level);
    planned = planTiredness({ level, blocks, commitments, today, now });
  } else if (kind === "brain") {
    const text = str(body.text, 4000);
    if (!text) return bad("Write or dictate a brain dump first.");
    const hints = await optionalBrainHints(text);
    const enriched = hints
      ? `${text}\n${hints.tiredness ? `${hints.tiredness} tiredness` : ""} ${(hints.subjects ?? []).join(" ")}`.trim()
      : text;
    planned = planBrainDump({ text: enriched, blocks, commitments, today, now });
  } else if (kind === "fix") {
    planned = planFixWeek({ blocks, today });
  } else if (kind === "adapt") {
    planned = planAdaptScores({ blocks, commitments, scores: await listScores(scope), today });
  } else if (kind === "slot") {
    const title = str(body.title, 160);
    const duration = Number(body.duration) || 30;
    if (!title) return bad("Title is required.");
    planned = planSlotActivity({
      blocks,
      today,
      now,
      title,
      duration,
      description: str(body.description, 500) || "College suggestion. Placed in an open slot.",
      colorId: str(body.colorId, 4) || "8",
    });
  } else if (kind === "math-repair") {
    const weak = latestMathUnderHalf(await listScores(scope));
    if (!weak) return bad("Math HL repair opens only when the latest Math AA HL score is under 50%.");
    planned = planMathRepair({ blocks, today, scoreLabel: `${weak.score}/${weak.maxScore}` });
  } else {
    return bad("Unknown plan type.");
  }
  if (kind !== "fix" && kind !== "math-repair" && kind !== "slot") {
    planned = { ...planned, changes: [...planned.changes, ...proposeLateNightMoves(blocks, today)] };
  }
  const preview: PlanPreview = { id: newId("preview"), kind, ...planned };
  await savePreview(scope, preview);
  return json({ preview });
}

async function applyPlan(scope: Scope, request: Request) {
  const body = await readBody(request);
  const preview = await getPreview(scope, str(body.id, 80));
  if (!preview) return bad("Preview not found", 404);
  const incoming = Array.isArray(body.changes) ? (body.changes as PlanChange[]) : preview.changes;
  const merged = preview.changes.map((change) => {
    const edit = incoming.find((c) => c.id === change.id);
    if (!edit) return change;
    return {
      ...change,
      included: edit.included !== false,
      after: edit.after ?? change.after,
    };
  });
  await rememberUndo(scope, preview.title);
  const blocks = await listBlocks(scope);
  const next = applyPreviewToBlocks(blocks, merged);
  const beforeIds = new Set(blocks.map((b) => b.id));
  for (const block of next) {
    if (!beforeIds.has(block.id)) {
      await insertBlock(scope, block);
      await pushIfPossible(scope, block);
      continue;
    }
    const prev = blocks.find((b) => b.id === block.id);
    if (!prev) continue;
    if (prev.start !== block.start || prev.end !== block.end || prev.summary !== block.summary || prev.description !== block.description || prev.colorId !== block.colorId) {
      if (prev.pinned) continue;
      await updateBlock(scope, block);
      await pushIfPossible(scope, block);
    }
  }
  return json({ ok: true, blocks: await listBlocks(scope), undoLabel: preview.title });
}

async function undoPlan(scope: Scope) {
  const label = await restoreLatestUndo(scope);
  if (!label) return bad("Nothing to undo.");
  return json({ ok: true, label, blocks: await listBlocks(scope) });
}

async function resetCalendar(scope: Scope) {
  await rememberUndo(scope, "Reset calendar");
  await seedCalendar(scope);
  const { ensureHubBlocks } = await import("./hub");
  await ensureHubBlocks(scope);
  return json({ ok: true, blocks: await listBlocks(scope) });
}

function requestOrigin(request: Request, bodyOrigin?: string): string {
  const origin = request.headers.get("origin");
  if (origin && /^https?:\/\/[^/]+$/.test(origin)) return origin;
  if (bodyOrigin && /^https?:\/\/[^/]+$/.test(bodyOrigin)) return bodyOrigin;
  return new URL(request.url).origin;
}

async function startGoogle(scope: Scope, request: Request) {
  const body = await readBody(request);
  const status = await googleStatus(scope);
  if (!status.configured) {
    return json({
      configured: false,
      message: "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in App Secrets, then connect. The planner already works on the local calendar.",
    });
  }
  const url = await beginGoogleAuth(scope, requestOrigin(request, str(body.origin, 200)));
  return json({ configured: true, url });
}

async function syncGoogle(scope: Scope) {
  const status = await googleStatus(scope);
  if (!status.connected) return bad("Connect Google Calendar first.");
  const pulled = await pullGoogle(scope);
  return json({ ok: true, ...pulled, blocks: await listBlocks(scope) });
}

async function googleCallback(request: Request) {
  const identityScope = await withScope(request);
  if (identityScope instanceof Response) return identityScope;
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) return bad("Google Calendar connection was cancelled.");
  await finishGoogleAuth(identityScope, code, state);
  return new Response(null, { status: 302, headers: { location: "/settings?google=connected", "cache-control": "private, no-store" } });
}
