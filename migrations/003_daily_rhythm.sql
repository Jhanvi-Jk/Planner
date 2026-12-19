alter table planner_settings alter column display_name set default 'Jhanvi';

create table if not exists daily_rhythm (
  owner_sub text not null,
  stage text not null,
  day date not null,
  glasses integer not null default 0,
  liters real not null default 0,
  primary key (owner_sub, stage, day)
);
