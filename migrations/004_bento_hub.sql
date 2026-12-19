alter table planner_settings add column if not exists theme text not null default 'light';

create table if not exists sidebar_todos (
  id text not null,
  owner_sub text not null,
  stage text not null,
  text text not null,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (owner_sub, stage, id)
);

create table if not exists error_book (
  id text not null,
  owner_sub text not null,
  stage text not null,
  title text not null,
  subject text not null default '',
  gap text not null default '',
  why text not null default '',
  steps jsonb not null default '[]'::jsonb,
  links jsonb not null default '[]'::jsonb,
  duration_min integer not null default 30,
  status text not null default 'open',
  source text not null default 'seed',
  created_at timestamptz not null default now(),
  primary key (owner_sub, stage, id)
);

create table if not exists assignments (
  id text not null,
  owner_sub text not null,
  stage text not null,
  title text not null,
  subject text not null default '',
  due_on date,
  priority text not null default 'medium',
  status text not null default 'not_started',
  subtasks jsonb not null default '[]'::jsonb,
  submission_link text not null default '',
  duration_tag text not null default '',
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (owner_sub, stage, id)
);

create table if not exists syllabus_topics (
  id text not null,
  owner_sub text not null,
  stage text not null,
  subject text not null,
  topic text not null,
  done boolean not null default false,
  weak boolean not null default false,
  sort_order integer not null default 0,
  primary key (owner_sub, stage, id)
);

create table if not exists subject_resources (
  id text not null,
  owner_sub text not null,
  stage text not null,
  subject text not null,
  title text not null,
  href text not null,
  created_at timestamptz not null default now(),
  primary key (owner_sub, stage, id)
);

create table if not exists sticky_notes (
  id text not null,
  owner_sub text not null,
  stage text not null,
  text text not null,
  color text not null default 'lavender',
  created_at timestamptz not null default now(),
  primary key (owner_sub, stage, id)
);

create table if not exists inboxia_sessions (
  id text not null,
  owner_sub text not null,
  stage text not null,
  title text not null,
  start_at timestamptz,
  end_at timestamptz,
  due_on date,
  kind text not null default 'session',
  email_note text not null default '',
  block_id text,
  created_at timestamptz not null default now(),
  primary key (owner_sub, stage, id)
);

create table if not exists topik_progress (
  owner_sub text not null,
  stage text not null,
  words integer not null default 0,
  grammar integer not null default 0,
  sentences integer not null default 0,
  primary key (owner_sub, stage)
);

create table if not exists college_notes (
  owner_sub text not null,
  stage text not null,
  statement_progress integer not null default 0,
  interview_notes text not null default '',
  primary key (owner_sub, stage)
);
