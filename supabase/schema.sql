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

-- ---------- Social: workouts posted to your friends ----------
-- Friends, usernames and sign-up approval are traq's (traq.friendships,
-- traq.profiles, traq.members): one list for both apps.
-- A workout is only visible to friends once you post it (posted_at). They read
-- it through jim.feed(), never from the table, so what isn't listed there
-- (a gym's address and coordinates) stays private.

alter table jim.sessions add column if not exists description text
  check (description is null or char_length(description) <= 500);
alter table jim.sessions add column if not exists posted_at timestamptz;

create index if not exists sessions_posted_idx on jim.sessions (user_id, posted_at desc) where posted_at is not null;

-- Your posts and your friends', newest first. person: only this one's;
-- posted_before: the next page
create or replace function jim.feed(posted_before timestamptz default null, person uuid default null, max_rows int default 20)
returns table (
  id uuid, user_id uuid, name text, description text, place text,
  started_at timestamptz, ended_at timestamptz, posted_at timestamptz, exercises jsonb
)
language sql stable security definer set search_path = '' as $$
  select s.id, s.user_id, s.name, s.description,
    case
      when s.gym ->> 'id' = 'home' then 'Home'
      when position(lower(s.gym ->> 'area') in lower(s.gym ->> 'name')) > 0 then s.gym ->> 'name'
      else nullif(concat_ws(', ', nullif(s.gym ->> 'name', ''), nullif(s.gym ->> 'area', '')), '')
    end,
    s.started_at, s.ended_at, s.posted_at, s.exercises
  from jim.sessions s
  where s.posted_at is not null
    and s.ended_at is not null
    and (select traq.is_approved())
    and (
      s.user_id = (select auth.uid())
      or (traq.is_approved(s.user_id) and traq.are_friends((select auth.uid()), s.user_id))
    )
    and (posted_before is null or s.posted_at < posted_before)
    and (person is null or s.user_id = person)
  order by s.posted_at desc
  limit least(greatest(coalesce(max_rows, 20), 1), 50);
$$;

revoke execute on function jim.feed(timestamptz, uuid, int) from public, anon;
grant execute on function jim.feed(timestamptz, uuid, int) to authenticated;

notify pgrst, 'reload schema';

-- ---------- Social: comments and reactions ----------
-- Everyone who can see a post can comment and react. Replies go one level
-- deep: a reply's parent is always a comment on the post itself.

create or replace function jim.can_see_post(post uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select traq.is_approved() and exists (
    select 1 from jim.sessions s
    where s.id = post and s.posted_at is not null and s.ended_at is not null
      and (s.user_id = auth.uid() or (traq.is_approved(s.user_id) and traq.are_friends(auth.uid(), s.user_id)))
  );
$$;

create or replace function jim.owns_post(post uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from jim.sessions s where s.id = post and s.user_id = auth.uid());
$$;

create table if not exists jim.comments (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references jim.sessions (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  parent_id uuid references jim.comments (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists comments_session_idx on jim.comments (session_id, created_at);
create index if not exists comments_parent_idx on jim.comments (parent_id);
create index if not exists comments_user_idx on jim.comments (user_id);

-- A comment on this post that isn't a reply itself
create or replace function jim.is_thread(comment uuid, post uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from jim.comments c where c.id = comment and c.session_id = post and c.parent_id is null);
$$;

-- One reaction per person on a post (comment_id empty) or on a comment
create table if not exists jim.reactions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references jim.sessions (id) on delete cascade,
  comment_id uuid references jim.comments (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  emoji text not null check (emoji in ('💪', '🔥', '👏', '❤️', '😂', '😮')),
  created_at timestamptz not null default now()
);

create unique index if not exists reactions_one_idx on jim.reactions (session_id, user_id, comment_id) nulls not distinct;
create index if not exists reactions_comment_idx on jim.reactions (comment_id);
create index if not exists reactions_user_idx on jim.reactions (user_id);

-- Sets your reaction (new_emoji empty: takes it back)
create or replace function jim.react(post uuid, new_emoji text default null, on_comment uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not jim.can_see_post(post) then
    raise exception 'This post isn''t available any more';
  end if;
  if on_comment is not null and not exists (select 1 from jim.comments c where c.id = on_comment and c.session_id = post) then
    raise exception 'This comment isn''t available any more';
  end if;
  if new_emoji is null then
    delete from jim.reactions r
    where r.session_id = post and r.user_id = auth.uid() and r.comment_id is not distinct from on_comment;
  else
    insert into jim.reactions (session_id, comment_id, user_id, emoji) values (post, on_comment, auth.uid(), new_emoji)
    on conflict (session_id, user_id, comment_id) do update set emoji = excluded.emoji, created_at = now();
  end if;
end;
$$;

revoke execute on function jim.can_see_post(uuid), jim.owns_post(uuid), jim.is_thread(uuid, uuid), jim.react(uuid, text, uuid) from public, anon;
grant execute on function jim.can_see_post(uuid), jim.owns_post(uuid), jim.is_thread(uuid, uuid), jim.react(uuid, text, uuid) to authenticated;

alter table jim.comments enable row level security;
alter table jim.reactions enable row level security;
-- Who and when are filled in by the database; reactions only through jim.react
grant select, delete on jim.comments to authenticated;
grant insert (session_id, parent_id, body) on jim.comments to authenticated;
grant select on jim.reactions to authenticated;

drop policy if exists "See comments on visible posts" on jim.comments;
create policy "See comments on visible posts" on jim.comments
  for select to authenticated
  using (jim.can_see_post(session_id) and traq.is_approved(user_id));

drop policy if exists "Comment on visible posts" on jim.comments;
create policy "Comment on visible posts" on jim.comments
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and jim.can_see_post(session_id)
    and (parent_id is null or jim.is_thread(parent_id, session_id))
  );

-- Your own comments, and any comment on your post
drop policy if exists "Delete comments" on jim.comments;
create policy "Delete comments" on jim.comments
  for delete to authenticated
  using ((select traq.is_approved()) and (user_id = (select auth.uid()) or jim.owns_post(session_id)));

drop policy if exists "See reactions on visible posts" on jim.reactions;
create policy "See reactions on visible posts" on jim.reactions
  for select to authenticated
  using (jim.can_see_post(session_id) and traq.is_approved(user_id));

notify pgrst, 'reload schema';
