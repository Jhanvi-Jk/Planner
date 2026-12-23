import { isProtectedCommitment, subjectKey } from "./subjects";
import type { Block } from "./types";

/** Minutes after a block starts before we treat it as a late start. */
const LATE_AFTER_MIN = 5;
/** An upcoming block this close wins over an older missed one. */
const SOON_MIN = 15;

export type DueTask = { id: string; title: string; subject: string };
export type FocusState = "now" | "late" | "missed" | "due" | "next";
export type FocusPick = { id: string; kind: "block" | "assignment"; title: string; subject: string; start: string | null; state: FocusState };

function stateOf(block: Block, now: number): FocusState {
  const start = new Date(block.start).getTime();
  if (new Date(block.end).getTime() <= now) return "missed";
  if (start > now) return "next";
  return now - start > LATE_AFTER_MIN * 60000 ? "late" : "now";
}

/** Today's open work, best thing to start first. Rest and appointments are never offered. */
export function focusQueue(blocks: Block[], due: DueTask[], now: number): FocusPick[] {
  const picks: FocusPick[] = blocks
    .filter((block) => !block.completed && !isProtectedCommitment(block.summary))
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((block) => ({ id: block.id, kind: "block", title: block.summary, subject: block.summary, start: block.start, state: stateOf(block, now) }));
  const active = picks.filter((pick) => pick.state === "now" || pick.state === "late");
  const missed = picks.filter((pick) => pick.state === "missed").reverse();
  const next = picks.filter((pick) => pick.state === "next");
  const isSoon = (pick: FocusPick) => new Date(pick.start ?? 0).getTime() - now <= SOON_MIN * 60000;
  const dueToday = due.map((task): FocusPick => ({ id: task.id, kind: "assignment", title: task.title, subject: `${task.subject} ${task.title}`, start: null, state: "due" }));
  return [...active, ...next.filter(isSoon), ...dueToday, ...missed, ...next.filter((pick) => !isSoon(pick))];
}

const FIRST_STEPS: Record<string, string> = {
  math: "Open one question. Copy it onto paper. Try only the first line.",
  physics: "Open one question. Write down what it gives you and what it asks for.",
  cs: "Open one question. Write the first line of your answer, even if it is wrong.",
  econ: "Close your notes. Write down three things you remember about this topic.",
  ieo: "Open the paper. Answer question 1 only.",
  sat: "Open the practice set. Answer question 1 only.",
  english: "Open the document. Write one bad sentence. You can fix it later.",
  french: "Say or write three words from the last lesson.",
  topik: "Open your word list. Learn three words.",
  paper: "Open the document. Write one bad sentence. You can fix it later.",
  schoolfind: "Open the project. Write down the one thing you will change.",
};

export function firstStep(subject: string): string {
  return FIRST_STEPS[subjectKey(subject) ?? ""] ?? "Open what you need. Do the smallest part first.";
}
