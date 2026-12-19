import { newId } from "./ids";
import {
  deleteAllBlocks,
  insertBlock,
  latestUndo,
  listBlocks,
  listChecklist,
  listCommitments,
  listDeadlines,
  listProfile,
  listScores,
  listTasks,
  listTop3,
  pushUndo,
  deleteUndo,
  setChecklistDone,
  setDeadlineStatus,
  setProfileScore,
  updateTask,
} from "./repo";
import type { Block, Scope } from "./types";

export async function captureSnapshot(scope: Scope) {
  return {
    blocks: await listBlocks(scope),
    top3: await listTop3(scope),
    tasks: await listTasks(scope),
    scores: await listScores(scope),
    commitments: await listCommitments(scope),
    checklist: await listChecklist(scope),
    deadlines: await listDeadlines(scope),
    profile: await listProfile(scope),
  };
}

export async function rememberUndo(scope: Scope, label: string) {
  const snapshot = await captureSnapshot(scope);
  await pushUndo(scope, newId("undo"), label, snapshot);
}

export async function restoreLatestUndo(scope: Scope) {
  const latest = await latestUndo(scope);
  if (!latest) return null;
  const snap = latest.snapshot as Awaited<ReturnType<typeof captureSnapshot>>;
  await deleteAllBlocks(scope);
  for (const block of snap.blocks as Block[]) await insertBlock(scope, block);
  for (const item of snap.checklist) await setChecklistDone(scope, item.id, item.done);
  for (const item of snap.deadlines) await setDeadlineStatus(scope, item.id, item.status);
  for (const item of snap.profile) await setProfileScore(scope, item.area, item.score);
  for (const task of snap.tasks) await updateTask(scope, task.id, task.text, task.done);
  await deleteUndo(scope, latest.id);
  return latest.label;
}
