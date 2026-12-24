import { sql } from "./db";
import type { MemoryReview } from "./memory";
import type { Scope } from "./types";

function num(value: unknown): number {
  return typeof value === "number" ? value : Number(value);
}

function day(value: unknown): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const text = String(value);
  return text.length >= 10 ? text.slice(0, 10) : text;
}

function iso(value: unknown): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  return new Date(String(value)).toISOString();
}

function jsonValue<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

export type SidebarTodo = { id: string; text: string; done: boolean };
export type ErrorStep = { id: string; text: string; done: boolean };
export type ErrorLink = { title: string; href: string };
export type ErrorEntry = {
  id: string;
  title: string;
  subject: string;
  gap: string;
  why: string;
  steps: ErrorStep[];
  links: ErrorLink[];
  durationMin: number;
  status: string;
  source: string;
};
export type Assignment = {
  id: string;
  title: string;
  subject: string;
  dueOn: string | null;
  priority: string;
  status: string;
  subtasks: ErrorStep[];
  submissionLink: string;
  durationTag: string;
  completedAt: string | null;
};
export type SyllabusTopic = { id: string; subject: string; topic: string; done: boolean; weak: boolean; sortOrder: number };
export type SubjectResource = { id: string; subject: string; title: string; href: string };
export type StickyNote = { id: string; text: string; color: string };
export type InboxiaSession = {
  id: string;
  title: string;
  start: string | null;
  end: string | null;
  dueOn: string | null;
  kind: string;
  emailNote: string;
  blockId: string | null;
};

export async function getTheme(scope: Scope): Promise<string> {
  const rows = await sql<{ theme: string }>(
    "select theme from planner_settings where owner_sub=$1 and stage=$2",
    [scope.sub, scope.stage],
  );
  return rows[0]?.theme === "dark" ? "dark" : "light";
}

export async function setTheme(scope: Scope, theme: string) {
  await sql("update planner_settings set theme=$3 where owner_sub=$1 and stage=$2", [scope.sub, scope.stage, theme]);
}

export async function listSidebarTodos(scope: Scope): Promise<SidebarTodo[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, text, done from sidebar_todos where owner_sub=$1 and stage=$2 order by done, created_at",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({ id: String(r.id), text: String(r.text), done: Boolean(r.done) }));
}

export async function insertSidebarTodo(scope: Scope, item: SidebarTodo) {
  await sql(
    "insert into sidebar_todos (id, owner_sub, stage, text, done) values ($1,$2,$3,$4,$5)",
    [item.id, scope.sub, scope.stage, item.text, item.done],
  );
}

export async function updateSidebarTodo(scope: Scope, id: string, text: string, done: boolean) {
  await sql("update sidebar_todos set text=$4, done=$5 where owner_sub=$1 and stage=$2 and id=$3", [
    scope.sub, scope.stage, id, text, done,
  ]);
}

export async function deleteSidebarTodo(scope: Scope, id: string) {
  await sql("delete from sidebar_todos where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id]);
}

export async function listErrors(scope: Scope): Promise<ErrorEntry[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, title, subject, gap, why, steps, links, duration_min, status, source from error_book where owner_sub=$1 and stage=$2 order by status, created_at",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    subject: String(r.subject ?? ""),
    gap: String(r.gap ?? ""),
    why: String(r.why ?? ""),
    steps: jsonValue<ErrorStep[]>(r.steps, []),
    links: jsonValue<ErrorLink[]>(r.links, []),
    durationMin: num(r.duration_min),
    status: String(r.status),
    source: String(r.source),
  }));
}

export async function upsertError(scope: Scope, entry: ErrorEntry) {
  await sql(
    `insert into error_book (id, owner_sub, stage, title, subject, gap, why, steps, links, duration_min, status, source)
     values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10,$11,$12)
     on conflict (owner_sub, stage, id) do update set
       title=excluded.title, subject=excluded.subject, gap=excluded.gap, why=excluded.why,
       steps=excluded.steps, links=excluded.links, duration_min=excluded.duration_min, status=excluded.status`,
    [
      entry.id, scope.sub, scope.stage, entry.title, entry.subject, entry.gap, entry.why,
      JSON.stringify(entry.steps), JSON.stringify(entry.links), entry.durationMin, entry.status, entry.source,
    ],
  );
}

export async function listAssignments(scope: Scope): Promise<Assignment[]> {
  const rows = await sql<Record<string, unknown>>(
    `select id, title, subject, due_on, priority, status, subtasks, submission_link, duration_tag, completed_at
     from assignments where owner_sub=$1 and stage=$2 order by due_on nulls last, created_at`,
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    subject: String(r.subject ?? ""),
    dueOn: day(r.due_on),
    priority: String(r.priority),
    status: String(r.status),
    subtasks: jsonValue<ErrorStep[]>(r.subtasks, []),
    submissionLink: String(r.submission_link ?? ""),
    durationTag: String(r.duration_tag ?? ""),
    completedAt: iso(r.completed_at),
  }));
}

export async function upsertAssignment(scope: Scope, item: Assignment) {
  await sql(
    `insert into assignments
      (id, owner_sub, stage, title, subject, due_on, priority, status, subtasks, submission_link, duration_tag, completed_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12)
     on conflict (owner_sub, stage, id) do update set
       title=excluded.title, subject=excluded.subject, due_on=excluded.due_on, priority=excluded.priority,
       status=excluded.status, subtasks=excluded.subtasks, submission_link=excluded.submission_link,
       duration_tag=excluded.duration_tag, completed_at=excluded.completed_at`,
    [
      item.id, scope.sub, scope.stage, item.title, item.subject, item.dueOn, item.priority, item.status,
      JSON.stringify(item.subtasks), item.submissionLink, item.durationTag, item.completedAt,
    ],
  );
}

export async function deleteAssignment(scope: Scope, id: string) {
  await sql("delete from assignments where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id]);
}

export async function listTopics(scope: Scope): Promise<SyllabusTopic[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, subject, topic, done, weak, sort_order from syllabus_topics where owner_sub=$1 and stage=$2 order by subject, sort_order",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    subject: String(r.subject),
    topic: String(r.topic),
    done: Boolean(r.done),
    weak: Boolean(r.weak),
    sortOrder: num(r.sort_order),
  }));
}

export async function insertTopic(scope: Scope, topic: SyllabusTopic) {
  await sql(
    `insert into syllabus_topics (id, owner_sub, stage, subject, topic, done, weak, sort_order)
     values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict do nothing`,
    [topic.id, scope.sub, scope.stage, topic.subject, topic.topic, topic.done, topic.weak, topic.sortOrder],
  );
}

export async function updateTopic(scope: Scope, id: string, done: boolean, weak: boolean) {
  await sql("update syllabus_topics set done=$4, weak=$5 where owner_sub=$1 and stage=$2 and id=$3", [
    scope.sub, scope.stage, id, done, weak,
  ]);
}

export async function listResources(scope: Scope): Promise<SubjectResource[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, subject, title, href from subject_resources where owner_sub=$1 and stage=$2 order by subject, title",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({ id: String(r.id), subject: String(r.subject), title: String(r.title), href: String(r.href) }));
}

export async function insertResource(scope: Scope, resource: SubjectResource) {
  await sql(
    `insert into subject_resources (id, owner_sub, stage, subject, title, href)
     values ($1,$2,$3,$4,$5,$6) on conflict do nothing`,
    [resource.id, scope.sub, scope.stage, resource.subject, resource.title, resource.href],
  );
}

export async function deleteResource(scope: Scope, id: string) {
  await sql("delete from subject_resources where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id]);
}

export async function listStickies(scope: Scope): Promise<StickyNote[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, text, color from sticky_notes where owner_sub=$1 and stage=$2 order by created_at",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({ id: String(r.id), text: String(r.text), color: String(r.color) }));
}

export async function upsertSticky(scope: Scope, note: StickyNote) {
  await sql(
    `insert into sticky_notes (id, owner_sub, stage, text, color) values ($1,$2,$3,$4,$5)
     on conflict (owner_sub, stage, id) do update set text=excluded.text, color=excluded.color`,
    [note.id, scope.sub, scope.stage, note.text, note.color],
  );
}

export async function deleteSticky(scope: Scope, id: string) {
  await sql("delete from sticky_notes where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id]);
}

export async function listInboxia(scope: Scope): Promise<InboxiaSession[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, title, start_at, end_at, due_on, kind, email_note, block_id from inboxia_sessions where owner_sub=$1 and stage=$2 order by coalesce(start_at, due_on::timestamptz), title",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    start: iso(r.start_at),
    end: iso(r.end_at),
    dueOn: day(r.due_on),
    kind: String(r.kind),
    emailNote: String(r.email_note ?? ""),
    blockId: r.block_id ? String(r.block_id) : null,
  }));
}

export async function upsertInboxia(scope: Scope, session: InboxiaSession) {
  await sql(
    `insert into inboxia_sessions (id, owner_sub, stage, title, start_at, end_at, due_on, kind, email_note, block_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     on conflict (owner_sub, stage, id) do update set
       title=excluded.title, start_at=excluded.start_at, end_at=excluded.end_at, due_on=excluded.due_on,
       kind=excluded.kind, email_note=excluded.email_note, block_id=excluded.block_id`,
    [
      session.id, scope.sub, scope.stage, session.title, session.start, session.end, session.dueOn,
      session.kind, session.emailNote, session.blockId,
    ],
  );
}

export async function getTopikProgress(scope: Scope) {
  const rows = await sql<{ words: number; grammar: number; sentences: number }>(
    "select words, grammar, sentences from topik_progress where owner_sub=$1 and stage=$2",
    [scope.sub, scope.stage],
  );
  return rows[0]
    ? { words: num(rows[0].words), grammar: num(rows[0].grammar), sentences: num(rows[0].sentences) }
    : { words: 0, grammar: 0, sentences: 0 };
}

export async function saveTopikProgress(scope: Scope, words: number, grammar: number, sentences: number) {
  await sql(
    `insert into topik_progress (owner_sub, stage, words, grammar, sentences) values ($1,$2,$3,$4,$5)
     on conflict (owner_sub, stage) do update set words=excluded.words, grammar=excluded.grammar, sentences=excluded.sentences`,
    [scope.sub, scope.stage, words, grammar, sentences],
  );
}

export async function getCollegeNotes(scope: Scope) {
  const rows = await sql<{ statement_progress: number; interview_notes: string }>(
    "select statement_progress, interview_notes from college_notes where owner_sub=$1 and stage=$2",
    [scope.sub, scope.stage],
  );
  return rows[0]
    ? { statementProgress: num(rows[0].statement_progress), interviewNotes: String(rows[0].interview_notes ?? "") }
    : { statementProgress: 0, interviewNotes: "" };
}

export async function listCompetitionStatus(scope: Scope): Promise<Record<string, string>> {
  const rows = await sql<{ id: string; status: string }>(
    "select id, status from competition_status where owner_sub=$1 and stage=$2",
    [scope.sub, scope.stage],
  );
  return Object.fromEntries(rows.map((row) => [row.id, row.status]));
}

export async function saveCompetitionStatus(scope: Scope, id: string, status: string) {
  await sql(
    `insert into competition_status (id, owner_sub, stage, status) values ($1,$2,$3,$4)
     on conflict (owner_sub, stage, id) do update set status=excluded.status`,
    [id, scope.sub, scope.stage, status],
  );
}

export async function saveCollegeNotes(scope: Scope, statementProgress: number, interviewNotes: string) {
  await sql(
    `insert into college_notes (owner_sub, stage, statement_progress, interview_notes) values ($1,$2,$3,$4)
     on conflict (owner_sub, stage) do update set statement_progress=excluded.statement_progress, interview_notes=excluded.interview_notes`,
    [scope.sub, scope.stage, statementProgress, interviewNotes],
  );
}

export async function listReviews(scope: Scope): Promise<MemoryReview[]> {
  // Cast to text: a driver Date would shift the day in some server time zones.
  const rows = await sql<Record<string, unknown>>(
    "select id, subject, topic, question, answer, step, due_on::text as due_on from memory_reviews where owner_sub=$1 and stage=$2 order by created_at, id",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    subject: String(r.subject),
    topic: String(r.topic),
    question: String(r.question),
    answer: String(r.answer),
    step: num(r.step),
    dueOn: day(r.due_on),
  }));
}

export async function insertReview(scope: Scope, review: MemoryReview) {
  await sql(
    `insert into memory_reviews (id, owner_sub, stage, subject, topic, question, answer, step, due_on)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [review.id, scope.sub, scope.stage, review.subject, review.topic, review.question, review.answer, review.step, review.dueOn],
  );
}

export async function updateReviewSchedule(scope: Scope, id: string, step: number, dueOn: string | null) {
  await sql("update memory_reviews set step=$4, due_on=$5 where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id, step, dueOn]);
}

export async function deleteReview(scope: Scope, id: string) {
  await sql("delete from memory_reviews where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id]);
}
