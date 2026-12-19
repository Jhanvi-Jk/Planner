create table if not exists planner_settings (
  owner_sub text not null,
  stage text not null,
  display_name text not null default 'Sunitha',
  seeded_at timestamptz,
  primary key (owner_sub, stage)
);

create table if not exists schedule_blocks (
  id text not null,
  owner_sub text not null,
  stage text not null,
  google_event_id text,
  summary text not null,
  description text not null default '',
  start_at timestamptz not null,
  end_at timestamptz not null,
  color_id text,
  pinned boolean not null default false,
  completed boolean not null default false,
  source text not null default 'user',
  commitment_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_sub, stage, id)
);

create index if not exists schedule_blocks_time_idx
  on schedule_blocks (owner_sub, stage, start_at);

create table if not exists top3_items (
  id text not null,
  owner_sub text not null,
  stage text not null,
  day date not null,
  position integer not null,
  text text not null default '',
  done boolean not null default false,
  primary key (owner_sub, stage, id)
);

create table if not exists tasks (
  id text not null,
  owner_sub text not null,
  stage text not null,
  text text not null,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (owner_sub, stage, id)
);

create table if not exists test_scores (
  id text not null,
  owner_sub text not null,
  stage text not null,
  subject text not null,
  score numeric not null,
  max_score numeric not null,
  taken_on date not null,
  weak_topics text not null default '',
  created_at timestamptz not null default now(),
  primary key (owner_sub, stage, id)
);

create table if not exists commitments (
  id text not null,
  owner_sub text not null,
  stage text not null,
  kind text not null,
  title text not null,
  subject text not null default '',
  weekday integer,
  start_time text,
  end_time text,
  on_date date,
  heavy boolean not null default false,
  place_on_calendar boolean not null default true,
  active boolean not null default true,
  notes text not null default '',
  primary key (owner_sub, stage, id)
);

create table if not exists checklist_items (
  id text not null,
  owner_sub text not null,
  stage text not null,
  project_id text not null,
  text text not null,
  done boolean not null default false,
  sort_order integer not null default 0,
  primary key (owner_sub, stage, id)
);

create table if not exists deadlines (
  id text not null,
  owner_sub text not null,
  stage text not null,
  title text not null,
  due_label text not null default '',
  due_on date,
  status text not null default 'pending',
  category text not null default 'opportunity',
  notes text not null default '',
  primary key (owner_sub, stage, id)
);

create table if not exists profile_scores (
  owner_sub text not null,
  stage text not null,
  area text not null,
  score integer not null,
  primary key (owner_sub, stage, area)
);

create table if not exists undo_stack (
  id text not null,
  owner_sub text not null,
  stage text not null,
  label text not null,
  snapshot jsonb not null,
  created_at timestamptz not null default now(),
  primary key (owner_sub, stage, id)
);

create table if not exists plan_previews (
  id text not null,
  owner_sub text not null,
  stage text not null,
  kind text not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  primary key (owner_sub, stage, id)
);

create table if not exists tiredness_log (
  owner_sub text not null,
  stage text not null,
  day date not null,
  level text not null,
  primary key (owner_sub, stage, day)
);

create table if not exists google_tokens (
  owner_sub text not null,
  stage text not null,
  access_token text,
  refresh_token text,
  expiry timestamptz,
  calendar_email text,
  oauth_state text,
  oauth_redirect text,
  updated_at timestamptz not null default now(),
  primary key (owner_sub, stage)
);
