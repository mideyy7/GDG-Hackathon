-- DevCore database. Paste into Supabase: SQL Editor -> New query -> Run.
-- Reconstructed from how the services read and write these tables
-- (the repo only ships the run_events migration).

create table if not exists task_runs (
  id            uuid primary key,
  user_id       text not null,
  repo          text,
  description   text,
  status        text not null default 'planning',
  channel       text,
  chat_id       text,
  plan_id       text,
  plan_details  jsonb,
  issue_number  integer,
  issue_url     text,
  branch_name   text,
  pr_number     integer,
  pr_url        text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_task_runs_user on task_runs (user_id, created_at desc);

create table if not exists user_preferences (
  user_id       text primary key,
  github_token  text,
  github_repo   text,
  updated_at    timestamptz not null default now()
);

create table if not exists run_events (
  id          uuid        primary key default gen_random_uuid(),
  run_id      uuid        not null references task_runs(id) on delete cascade,
  stage       text        not null,
  event_type  text        not null,
  message     text        not null default '',
  data        jsonb       not null default '{}',
  created_at  timestamptz not null default now()
);
create index if not exists idx_run_events_run_id_created_at on run_events (run_id, created_at asc);

-- Lock the tables to the backend. The services use the service-role key, which bypasses RLS;
-- with RLS on and no public policies, the anon key can't read stored GitHub tokens.
alter table task_runs        enable row level security;
alter table user_preferences enable row level security;
alter table run_events       enable row level security;
