export type Scope = { sub: string; stage: string };

export type Block = {
  id: string;
  googleEventId: string | null;
  summary: string;
  description: string;
  start: string;
  end: string;
  colorId: string | null;
  pinned: boolean;
  completed: boolean;
  source: string;
  commitmentId: string | null;
};

export type Top3Item = {
  id: string;
  day: string;
  position: number;
  text: string;
  done: boolean;
};

export type Task = {
  id: string;
  text: string;
  done: boolean;
  createdAt: string;
  completedAt: string | null;
};

export type TestScore = {
  id: string;
  subject: string;
  score: number;
  maxScore: number;
  takenOn: string;
  weakTopics: string;
};

export type Commitment = {
  id: string;
  kind: "recurring" | "test" | "oneoff";
  title: string;
  subject: string;
  weekday: number | null;
  startTime: string | null;
  endTime: string | null;
  onDate: string | null;
  heavy: boolean;
  placeOnCalendar: boolean;
  active: boolean;
  notes: string;
};

export type ChecklistItem = {
  id: string;
  projectId: string;
  text: string;
  done: boolean;
  sortOrder: number;
};

export type Deadline = {
  id: string;
  title: string;
  dueLabel: string;
  dueOn: string | null;
  status: string;
  category: string;
  notes: string;
};

export type ProfileScore = { area: string; score: number; target: number; note: string; sortOrder: number };

export type PillarStep = { id: string; pillarId: string; text: string; done: boolean; sortOrder: number };

export type ProofArtifact = {
  id: string;
  pillarId: string;
  label: string;
  value: string;
  done: boolean;
  kind: "text" | "check";
  sortOrder: number
};

export type CollegeNudge = {
  id: string;
  level: "emergency" | "warning" | "guard";
  title: string;
  detail: string;
  action?: "math-repair" | "college" | "proof";
  pillarId?: string;
};

export type PlanChange = {
  id: string;
  kind: "move" | "swap" | "resize" | "add" | "replace" | "keep" | "note";
  blockId?: string;
  title: string;
  reason: string;
  included: boolean;
  before?: { start: string; end: string; summary: string; description?: string; colorId?: string | null };
  after?: { start: string; end: string; summary: string; description?: string; colorId?: string | null };
};

export type PlanPreview = {
  id: string;
  kind: string;
  title: string;
  summary: string;
  changes: PlanChange[];
};

export type Tiredness = "low" | "medium" | "high";
