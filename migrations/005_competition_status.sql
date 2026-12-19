create table if not exists competition_status (
  id text not null,
  owner_sub text not null,
  stage text not null,
  status text not null default 'not_started',
  primary key (owner_sub, stage, id)
);
