import { subjectKey } from "./subjects";
import { addDays } from "./time";

/** `step` counts the reviews remembered so far. `dueOn` is null when all reviews are finished. */
export type MemoryReview = {
  id: string;
  subject: string;
  topic: string;
  question: string;
  answer: string;
  step: number;
  dueOn: string | null;
};

/** Days after study for each review. */
export const REVIEW_DAYS = [1, 3, 7, 21];
/** A check never asks more than this many questions at once. */
export const CHECK_SIZE = 5;

export function firstReviewOn(today: string): string {
  return addDays(today, REVIEW_DAYS[0]);
}

/** The gap counts from the day of the review, so a late review does not make the next ones pile up. */
export function gradeReview(step: number, remembered: boolean, today: string): { step: number; dueOn: string | null } {
  if (!remembered) return { step, dueOn: addDays(today, 1) };
  const next = step + 1;
  if (next >= REVIEW_DAYS.length) return { step: REVIEW_DAYS.length, dueOn: null };
  return { step: next, dueOn: addDays(today, REVIEW_DAYS[next] - REVIEW_DAYS[step]) };
}

export function dueReviews(reviews: MemoryReview[], today: string): MemoryReview[] {
  return reviews
    .filter((review) => review.dueOn !== null && review.dueOn <= today)
    .sort((a, b) => (a.dueOn ?? "").localeCompare(b.dueOn ?? ""));
}

const SUBJECT_LABELS: Record<string, string> = {
  math: "Math AA HL",
  physics: "Physics HL",
  econ: "Econ HL",
  cs: "CS SL",
  english: "English SL",
  french: "French ab initio",
  sat: "SAT",
  ieo: "IEO",
  topik: "TOPIK",
};

/** The Subjects page name for a task, or null when the task is not something to memorise. */
export function studySubject(text: string): string | null {
  return SUBJECT_LABELS[subjectKey(text) ?? ""] ?? null;
}
