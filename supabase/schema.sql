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
-- The exercises are kept in the row itself, in order:
--   [{ "id": "...", "name": "Butterfly", "sets": [{ "kg": 40 }, { "kg": 40 }, { "kg": null }] }]
-- Weights are always kilograms; the app shows them in your unit (Settings).

create table if not exists jim.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  exercises jsonb not null default '[]'::jsonb check (jsonb_typeof(exercises) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workouts_user_id_idx on jim.workouts (user_id);

-- ---------- Settings: each account's own (weight unit, ...) ----------

create table if not exists jim.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- Access: only your own rows, and only once approved ----------

grant select, insert, update, delete on jim.workouts to authenticated;
grant select, insert, update on jim.user_settings to authenticated;

alter table jim.workouts enable row level security;
alter table jim.user_settings enable row level security;

drop policy if exists "Own workouts" on jim.workouts;
create policy "Own workouts" on jim.workouts
  for all to authenticated
  using ((select auth.uid()) = user_id and (select traq.is_approved()))
  with check ((select auth.uid()) = user_id and (select traq.is_approved()));

drop policy if exists "Own settings" on jim.user_settings;
create policy "Own settings" on jim.user_settings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
