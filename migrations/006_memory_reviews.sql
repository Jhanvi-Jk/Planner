create table if not exists memory_reviews (
  id text not null,
  owner_sub text not null,
  stage text not null,
  subject text not null,
  topic text not null default '',
  question text not null,
  answer text not null default '',
  step integer not null default 0,
  due_on date,
  created_at timestamptz not null default now(),
  primary key (owner_sub, stage, id)
);
