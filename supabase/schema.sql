-- jim's database, in the same Supabase project as traq.
-- Logins (auth.users) are shared by all apps; each app keeps its tables in its
-- own schema. Sign-up approval is shared too: jim uses traq.is_approved().
--
-- Run all of this in Supabase → SQL Editor (safe to run again). Then add "jim"
-- to Settings → Data API → Exposed schemas (next to traq), so the app can
-- reach these tables.

create schema if not exists jim;
grant usage on schema jim to anon, authenticated, service_role;
alter default privileges in schema jim grant all on tables to service_role;
alter default privileges in schema jim grant all on functions to service_role;
alter default privileges in schema jim grant all on sequences to service_role;

-- ---------- Workouts: your workout plans ----------
-- The exercises are kept in the row itself, in order. Three kinds of exercise:
--   { "id": "...", "name": "Butterfly", "kind": "strength", "sets": [{ "kg": 40, "reps": 10 }, ...] }
--   { "id": "...", "name": "Running",   "kind": "cardio",   "sets": [{ "km": 5, "min": 30 }] }
--   { "id": "...", "name": "Plank",     "kind": "time",     "sets": [{ "sec": 60 }, ...] }
-- Always kilograms and kilometres; the app shows your units (Settings).

create table if not exists jim.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  exercises jsonb not null default '[]'::jsonb check (jsonb_typeof(exercises) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workouts_user_id_idx on jim.workouts (user_id);

-- ---------- Sessions: workouts you did (or are doing) ----------
-- Start = a row with started_at; Finish sets ended_at (duration = the
-- difference). While it runs, ended_at is empty and the exercises are saved as
-- you go, each set with "done": true / false. A copy of the plan, so editing
-- or deleting the plan later doesn't change your history.

create table if not exists jim.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_id uuid references jim.workouts (id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  started_at timestamptz not null default now(),
  ended_at timestamptz check (ended_at is null or ended_at >= started_at),
  exercises jsonb not null default '[]'::jsonb check (jsonb_typeof(exercises) = 'array'),
  updated_at timestamptz not null default now()
);

-- Where you trained, chosen after Finish: { "id", "name", "area", "address", "lat", "lon" }
-- (Home is only { "id": "home", "name": "Home" })
alter table jim.sessions add column if not exists gym jsonb check (gym is null or jsonb_typeof(gym) = 'object');

create index if not exists sessions_user_started_idx on jim.sessions (user_id, started_at desc);

-- Only one workout running at a time
create unique index if not exists sessions_one_running_idx on jim.sessions (user_id) where ended_at is null;

-- ---------- Settings: each account's own (weight unit, ...) ----------

create table if not exists jim.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- Access: only your own rows, and only once approved ----------

grant select, insert, update, delete on jim.workouts, jim.sessions to authenticated;
grant select, insert, update on jim.user_settings to authenticated;

alter table jim.workouts enable row level security;
alter table jim.sessions enable row level security;
alter table jim.user_settings enable row level security;

drop policy if exists "Own workouts" on jim.workouts;
create policy "Own workouts" on jim.workouts
  for all to authenticated
  using ((select auth.uid()) = user_id and (select traq.is_approved()))
  with check ((select auth.uid()) = user_id and (select traq.is_approved()));

drop policy if exists "Own sessions" on jim.sessions;
create policy "Own sessions" on jim.sessions
  for all to authenticated
  using ((select auth.uid()) = user_id and (select traq.is_approved()))
  with check ((select auth.uid()) = user_id and (select traq.is_approved()));

drop policy if exists "Own settings" on jim.user_settings;
create policy "Own settings" on jim.user_settings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
