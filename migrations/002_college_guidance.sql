alter table profile_scores add column if not exists target integer;
alter table profile_scores add column if not exists note text not null default '';
alter table profile_scores add column if not exists sort_order integer not null default 0;

create table if not exists pillar_steps (
  id text not null,
  owner_sub text not null,
  stage text not null,
  pillar_id text not null,
  text text not null,
  done boolean not null default false,
  sort_order integer not null default 0,
  primary key (owner_sub, stage, id)
);

create table if not exists proof_artifacts (
  id text not null,
  owner_sub text not null,
  stage text not null,
  pillar_id text not null,
  label text not null,
  value text not null default '',
  done boolean not null default false,
  kind text not null default 'text',
  sort_order integer not null default 0,
  primary key (owner_sub, stage, id)
);
