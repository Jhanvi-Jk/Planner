import { sql } from "./db";
import type {
  Block,
  ChecklistItem,
  Commitment,
  Deadline,
  PillarStep,
  PlanPreview,
  ProfileScore,
  ProofArtifact,
  Scope,
  Task,
  TestScore,
  Top3Item,
} from "./types";

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return new Date(String(value)).toISOString();
}

function day(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const text = String(value);
  return text.length >= 10 ? text.slice(0, 10) : text;
}

function num(value: unknown): number {
  return typeof value === "number" ? value : Number(value);
}

export async function getSettings(scope: Scope) {
  const rows = await sql<{ display_name: string; seeded_at: string | null }>(
    "select display_name, seeded_at from planner_settings where owner_sub = $1 and stage = $2",
    [scope.sub, scope.stage],
  );
  return rows[0] ?? null;
}

export async function upsertSettings(scope: Scope, displayName: string, seeded: boolean) {
  await sql(
    `insert into planner_settings (owner_sub, stage, display_name, seeded_at)
     values ($1, $2, $3, case when $4 then now() else null end)
     on conflict (owner_sub, stage) do update set display_name = excluded.display_name,
       seeded_at = coalesce(planner_settings.seeded_at, excluded.seeded_at)`,
    [scope.sub, scope.stage, displayName, seeded],
  );
}

export async function setDisplayName(scope: Scope, displayName: string) {
  await sql(
    `insert into planner_settings (owner_sub, stage, display_name, seeded_at)
     values ($1, $2, $3, now())
     on conflict (owner_sub, stage) do update set display_name = excluded.display_name`,
    [scope.sub, scope.stage, displayName],
  );
}

export async function listBlocks(scope: Scope): Promise<Block[]> {
  const rows = await sql<Record<string, unknown>>(
    `select id, google_event_id, summary, description, start_at, end_at, color_id, pinned, completed, source, commitment_id
     from schedule_blocks where owner_sub = $1 and stage = $2 order by start_at`,
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    googleEventId: r.google_event_id ? String(r.google_event_id) : null,
    summary: String(r.summary),
    description: String(r.description ?? ""),
    start: iso(r.start_at),
    end: iso(r.end_at),
    colorId: r.color_id ? String(r.color_id) : null,
    pinned: Boolean(r.pinned),
    completed: Boolean(r.completed),
    source: String(r.source),
    commitmentId: r.commitment_id ? String(r.commitment_id) : null,
  }));
}

export async function insertBlock(scope: Scope, block: Block) {
  await sql(
    `insert into schedule_blocks
      (id, owner_sub, stage, google_event_id, summary, description, start_at, end_at, color_id, pinned, completed, source, commitment_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      block.id,
      scope.sub,
      scope.stage,
      block.googleEventId,
      block.summary,
      block.description,
      block.start,
      block.end,
      block.colorId,
      block.pinned,
      block.completed,
      block.source,
      block.commitmentId,
    ],
  );
}

export async function updateBlock(scope: Scope, block: Block) {
  await sql(
    `update schedule_blocks set google_event_id=$4, summary=$5, description=$6, start_at=$7, end_at=$8,
      color_id=$9, pinned=$10, completed=$11, source=$12, commitment_id=$13, updated_at=now()
     where owner_sub=$1 and stage=$2 and id=$3`,
    [
      scope.sub,
      scope.stage,
      block.id,
      block.googleEventId,
      block.summary,
      block.description,
      block.start,
      block.end,
      block.colorId,
      block.pinned,
      block.completed,
      block.source,
      block.commitmentId,
    ],
  );
}

export async function deleteBlock(scope: Scope, id: string) {
  await sql("delete from schedule_blocks where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id]);
}

export async function deleteAllBlocks(scope: Scope) {
  await sql("delete from schedule_blocks where owner_sub=$1 and stage=$2", [scope.sub, scope.stage]);
}

export async function listTop3(scope: Scope, dayValue?: string): Promise<Top3Item[]> {
  const rows = dayValue
    ? await sql<Record<string, unknown>>(
        "select id, day, position, text, done from top3_items where owner_sub=$1 and stage=$2 and day=$3 order by position",
        [scope.sub, scope.stage, dayValue],
      )
    : await sql<Record<string, unknown>>(
        "select id, day, position, text, done from top3_items where owner_sub=$1 and stage=$2 order by day, position",
        [scope.sub, scope.stage],
      );
  return rows.map((r) => ({
    id: String(r.id),
    day: day(r.day),
    position: num(r.position),
    text: String(r.text),
    done: Boolean(r.done),
  }));
}

export async function upsertTop3(scope: Scope, item: Top3Item) {
  await sql(
    `insert into top3_items (id, owner_sub, stage, day, position, text, done)
     values ($1,$2,$3,$4,$5,$6,$7)
     on conflict (owner_sub, stage, id) do update set text=excluded.text, done=excluded.done, day=excluded.day, position=excluded.position`,
    [item.id, scope.sub, scope.stage, item.day, item.position, item.text, item.done],
  );
}

export async function listTasks(scope: Scope): Promise<Task[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, text, done, created_at, completed_at from tasks where owner_sub=$1 and stage=$2 order by created_at",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    text: String(r.text),
    done: Boolean(r.done),
    createdAt: iso(r.created_at),
    completedAt: r.completed_at ? iso(r.completed_at) : null,
  }));
}

export async function insertTask(scope: Scope, task: Task) {
  await sql(
    "insert into tasks (id, owner_sub, stage, text, done, created_at, completed_at) values ($1,$2,$3,$4,$5,$6,$7)",
    [task.id, scope.sub, scope.stage, task.text, task.done, task.createdAt, task.completedAt],
  );
}

export async function updateTask(scope: Scope, id: string, text: string, done: boolean) {
  await sql(
    "update tasks set text=$4, done=$5, completed_at=case when $5 then now() else null end where owner_sub=$1 and stage=$2 and id=$3",
    [scope.sub, scope.stage, id, text, done],
  );
}

export async function deleteTask(scope: Scope, id: string) {
  await sql("delete from tasks where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id]);
}

export async function listScores(scope: Scope): Promise<TestScore[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, subject, score, max_score, taken_on, weak_topics from test_scores where owner_sub=$1 and stage=$2 order by taken_on",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    subject: String(r.subject),
    score: num(r.score),
    maxScore: num(r.max_score),
    takenOn: day(r.taken_on),
    weakTopics: String(r.weak_topics ?? ""),
  }));
}

export async function insertScore(scope: Scope, score: TestScore) {
  await sql(
    "insert into test_scores (id, owner_sub, stage, subject, score, max_score, taken_on, weak_topics) values ($1,$2,$3,$4,$5,$6,$7,$8)",
    [score.id, scope.sub, scope.stage, score.subject, score.score, score.maxScore, score.takenOn, score.weakTopics],
  );
}

export async function deleteScore(scope: Scope, id: string) {
  await sql("delete from test_scores where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id]);
}

export async function listCommitments(scope: Scope): Promise<Commitment[]> {
  const rows = await sql<Record<string, unknown>>(
    `select id, kind, title, subject, weekday, start_time, end_time, on_date, heavy, place_on_calendar, active, notes
     from commitments where owner_sub=$1 and stage=$2 order by kind, title`,
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    kind: r.kind as Commitment["kind"],
    title: String(r.title),
    subject: String(r.subject ?? ""),
    weekday: r.weekday === null || r.weekday === undefined ? null : num(r.weekday),
    startTime: r.start_time ? String(r.start_time) : null,
    endTime: r.end_time ? String(r.end_time) : null,
    onDate: r.on_date ? day(r.on_date) : null,
    heavy: Boolean(r.heavy),
    placeOnCalendar: Boolean(r.place_on_calendar),
    active: Boolean(r.active),
    notes: String(r.notes ?? ""),
  }));
}

export async function upsertCommitment(scope: Scope, c: Commitment) {
  await sql(
    `insert into commitments
      (id, owner_sub, stage, kind, title, subject, weekday, start_time, end_time, on_date, heavy, place_on_calendar, active, notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     on conflict (owner_sub, stage, id) do update set
      kind=excluded.kind, title=excluded.title, subject=excluded.subject, weekday=excluded.weekday,
      start_time=excluded.start_time, end_time=excluded.end_time, on_date=excluded.on_date, heavy=excluded.heavy,
      place_on_calendar=excluded.place_on_calendar, active=excluded.active, notes=excluded.notes`,
    [c.id, scope.sub, scope.stage, c.kind, c.title, c.subject, c.weekday, c.startTime, c.endTime, c.onDate, c.heavy, c.placeOnCalendar, c.active, c.notes],
  );
}

export async function deleteCommitment(scope: Scope, id: string) {
  await sql("delete from commitments where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id]);
  await sql("delete from schedule_blocks where owner_sub=$1 and stage=$2 and commitment_id=$3", [scope.sub, scope.stage, id]);
}

export async function listChecklist(scope: Scope): Promise<ChecklistItem[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, project_id, text, done, sort_order from checklist_items where owner_sub=$1 and stage=$2 order by project_id, sort_order",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    projectId: String(r.project_id),
    text: String(r.text),
    done: Boolean(r.done),
    sortOrder: num(r.sort_order),
  }));
}

export async function setChecklistDone(scope: Scope, id: string, done: boolean) {
  await sql("update checklist_items set done=$4 where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id, done]);
}

export async function insertChecklist(scope: Scope, item: ChecklistItem) {
  await sql(
    "insert into checklist_items (id, owner_sub, stage, project_id, text, done, sort_order) values ($1,$2,$3,$4,$5,$6,$7)",
    [item.id, scope.sub, scope.stage, item.projectId, item.text, item.done, item.sortOrder],
  );
}

export async function listDeadlines(scope: Scope): Promise<Deadline[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, title, due_label, due_on, status, category, notes from deadlines where owner_sub=$1 and stage=$2 order by due_on nulls last, title",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    dueLabel: String(r.due_label ?? ""),
    dueOn: r.due_on ? day(r.due_on) : null,
    status: String(r.status),
    category: String(r.category),
    notes: String(r.notes ?? ""),
  }));
}

export async function setDeadlineStatus(scope: Scope, id: string, status: string) {
  await sql("update deadlines set status=$4 where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id, status]);
}

export async function insertDeadline(scope: Scope, d: Deadline) {
  await sql(
    "insert into deadlines (id, owner_sub, stage, title, due_label, due_on, status, category, notes) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
    [d.id, scope.sub, scope.stage, d.title, d.dueLabel, d.dueOn, d.status, d.category, d.notes],
  );
}

export async function listProfile(scope: Scope): Promise<ProfileScore[]> {
  const rows = await sql<Record<string, unknown>>(
    "select area, score, target, note, sort_order from profile_scores where owner_sub=$1 and stage=$2 order by sort_order, area",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    area: String(r.area),
    score: num(r.score),
    target: r.target == null ? 0 : num(r.target),
    note: String(r.note ?? ""),
    sortOrder: num(r.sort_order ?? 0),
  }));
}

export async function setProfileScore(scope: Scope, area: string, score: number) {
  await sql(
    `insert into profile_scores (owner_sub, stage, area, score) values ($1,$2,$3,$4)
     on conflict (owner_sub, stage, area) do update set score=excluded.score`,
    [scope.sub, scope.stage, area, score],
  );
}

export async function upsertProfileArea(
  scope: Scope,
  row: { area: string; score: number; target: number; note: string; sortOrder: number },
) {
  await sql(
    `insert into profile_scores (owner_sub, stage, area, score, target, note, sort_order)
     values ($1,$2,$3,$4,$5,$6,$7)
     on conflict (owner_sub, stage, area) do update set
       target=excluded.target, note=excluded.note, sort_order=excluded.sort_order`,
    [scope.sub, scope.stage, row.area, row.score, row.target, row.note, row.sortOrder],
  );
}

export async function insertProfile(scope: Scope, area: string, score: number) {
  await sql(
    "insert into profile_scores (owner_sub, stage, area, score) values ($1,$2,$3,$4) on conflict do nothing",
    [scope.sub, scope.stage, area, score],
  );
}

export async function listPillarSteps(scope: Scope): Promise<PillarStep[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, pillar_id, text, done, sort_order from pillar_steps where owner_sub=$1 and stage=$2 order by pillar_id, sort_order",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    pillarId: String(r.pillar_id),
    text: String(r.text),
    done: Boolean(r.done),
    sortOrder: num(r.sort_order),
  }));
}

export async function insertPillarStep(scope: Scope, step: PillarStep) {
  await sql(
    `insert into pillar_steps (id, owner_sub, stage, pillar_id, text, done, sort_order)
     values ($1,$2,$3,$4,$5,$6,$7) on conflict do nothing`,
    [step.id, scope.sub, scope.stage, step.pillarId, step.text, step.done, step.sortOrder],
  );
}

export async function setPillarStepDone(scope: Scope, id: string, done: boolean) {
  await sql("update pillar_steps set done=$4 where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id, done]);
}

export async function listProofs(scope: Scope): Promise<ProofArtifact[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, pillar_id, label, value, done, kind, sort_order from proof_artifacts where owner_sub=$1 and stage=$2 order by pillar_id, sort_order",
    [scope.sub, scope.stage],
  );
  return rows.map((r) => ({
    id: String(r.id),
    pillarId: String(r.pillar_id),
    label: String(r.label),
    value: String(r.value ?? ""),
    done: Boolean(r.done),
    kind: r.kind === "check" ? "check" : "text",
    sortOrder: num(r.sort_order),
  }));
}

export async function insertProof(scope: Scope, proof: ProofArtifact) {
  await sql(
    `insert into proof_artifacts (id, owner_sub, stage, pillar_id, label, value, done, kind, sort_order)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict do nothing`,
    [proof.id, scope.sub, scope.stage, proof.pillarId, proof.label, proof.value, proof.done, proof.kind, proof.sortOrder],
  );
}

export async function updateProof(scope: Scope, id: string, value: string, done: boolean) {
  await sql("update proof_artifacts set value=$4, done=$5 where owner_sub=$1 and stage=$2 and id=$3", [
    scope.sub,
    scope.stage,
    id,
    value,
    done,
  ]);
}

export async function savePreview(scope: Scope, preview: PlanPreview) {
  await sql(
    `insert into plan_previews (id, owner_sub, stage, kind, payload) values ($1,$2,$3,$4,$5::jsonb)
     on conflict (owner_sub, stage, id) do update set payload=excluded.payload, kind=excluded.kind`,
    [preview.id, scope.sub, scope.stage, preview.kind, JSON.stringify(preview)],
  );
}

export async function getPreview(scope: Scope, id: string): Promise<PlanPreview | null> {
  const rows = await sql<{ payload: PlanPreview | string }>(
    "select payload from plan_previews where owner_sub=$1 and stage=$2 and id=$3",
    [scope.sub, scope.stage, id],
  );
  if (!rows[0]) return null;
  const payload = rows[0].payload;
  return typeof payload === "string" ? (JSON.parse(payload) as PlanPreview) : payload;
}

export async function pushUndo(scope: Scope, id: string, label: string, snapshot: unknown) {
  await sql(
    "insert into undo_stack (id, owner_sub, stage, label, snapshot) values ($1,$2,$3,$4,$5::jsonb)",
    [id, scope.sub, scope.stage, label, JSON.stringify(snapshot)],
  );
}

export async function latestUndo(scope: Scope): Promise<{ id: string; label: string; snapshot: unknown } | null> {
  const rows = await sql<{ id: string; label: string; snapshot: unknown }>(
    "select id, label, snapshot from undo_stack where owner_sub=$1 and stage=$2 order by created_at desc limit 1",
    [scope.sub, scope.stage],
  );
  if (!rows[0]) return null;
  const snapshot = typeof rows[0].snapshot === "string" ? JSON.parse(rows[0].snapshot) : rows[0].snapshot;
  return { id: rows[0].id, label: rows[0].label, snapshot };
}

export async function deleteUndo(scope: Scope, id: string) {
  await sql("delete from undo_stack where owner_sub=$1 and stage=$2 and id=$3", [scope.sub, scope.stage, id]);
}

export async function logTiredness(scope: Scope, dayValue: string, level: string) {
  await sql(
    `insert into tiredness_log (owner_sub, stage, day, level) values ($1,$2,$3,$4)
     on conflict (owner_sub, stage, day) do update set level=excluded.level`,
    [scope.sub, scope.stage, dayValue, level],
  );
}

export async function getGoogle(scope: Scope) {
  const rows = await sql<Record<string, unknown>>(
    "select access_token, refresh_token, expiry, calendar_email, oauth_state, oauth_redirect from google_tokens where owner_sub=$1 and stage=$2",
    [scope.sub, scope.stage],
  );
  return rows[0] ?? null;
}

export async function saveGoogle(
  scope: Scope,
  patch: {
    accessToken?: string | null;
    refreshToken?: string | null;
    expiry?: string | null;
    calendarEmail?: string | null;
    oauthState?: string | null;
    oauthRedirect?: string | null;
  },
) {
  const current = await getGoogle(scope);
  await sql(
    `insert into google_tokens (owner_sub, stage, access_token, refresh_token, expiry, calendar_email, oauth_state, oauth_redirect, updated_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,now())
     on conflict (owner_sub, stage) do update set
       access_token=excluded.access_token, refresh_token=excluded.refresh_token, expiry=excluded.expiry,
       calendar_email=excluded.calendar_email, oauth_state=excluded.oauth_state, oauth_redirect=excluded.oauth_redirect, updated_at=now()`,
    [
      scope.sub,
      scope.stage,
      patch.accessToken === undefined ? (current?.access_token ?? null) : patch.accessToken,
      patch.refreshToken === undefined ? (current?.refresh_token ?? null) : patch.refreshToken,
      patch.expiry === undefined ? (current?.expiry ?? null) : patch.expiry,
      patch.calendarEmail === undefined ? (current?.calendar_email ?? null) : patch.calendarEmail,
      patch.oauthState === undefined ? (current?.oauth_state ?? null) : patch.oauthState,
      patch.oauthRedirect === undefined ? (current?.oauth_redirect ?? null) : patch.oauthRedirect,
    ],
  );
}

export async function clearGoogle(scope: Scope) {
  await sql("delete from google_tokens where owner_sub=$1 and stage=$2", [scope.sub, scope.stage]);
}

export async function getRhythm(scope: Scope, day: string) {
  const rows = await sql<{ glasses: number; liters: number }>(
    "select glasses, liters from daily_rhythm where owner_sub=$1 and stage=$2 and day=$3",
    [scope.sub, scope.stage, day],
  );
  return { glasses: rows[0] ? num(rows[0].glasses) : 0, liters: rows[0] ? Number(rows[0].liters) : 0 };
}

export async function saveRhythm(scope: Scope, day: string, glasses: number, liters: number) {
  await sql(
    `insert into daily_rhythm (owner_sub, stage, day, glasses, liters)
     values ($1,$2,$3,$4,$5)
     on conflict (owner_sub, stage, day) do update set glasses=excluded.glasses, liters=excluded.liters`,
    [scope.sub, scope.stage, day, glasses, liters],
  );
}

export async function rhythmStreak(scope: Scope, today: string) {
  const rows = await sql<{ day: string; glasses: number; liters: number }>(
    "select day, glasses, liters from daily_rhythm where owner_sub=$1 and stage=$2 and day<=$3 order by day desc limit 14",
    [scope.sub, scope.stage, today],
  );
  const byDay = new Map(rows.map((row) => [day(row.day), row]));
  let streak = 0;
  let cursor = today;
  for (let i = 0; i < 14; i++) {
    const row = byDay.get(cursor);
    if (!row || (num(row.glasses) < 4 && Number(row.liters) < 1)) break;
    streak += 1;
    const date = new Date(`${cursor}T12:00:00+05:30`);
    date.setDate(date.getDate() - 1);
    cursor = date.toISOString().slice(0, 10);
  }
  return streak;
}
