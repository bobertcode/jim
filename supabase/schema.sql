-- jim's database, in the same Supabase project as traq.
-- Logins (auth.users) are shared by all apps; each app keeps its tables in its
-- own schema. Sign-up approval is shared too: jim reads traq.members.
--
-- Run in Supabase → SQL Editor. Then add "jim" to Settings → Data API →
-- Exposed schemas (next to traq), so the app can reach its tables.
-- The landing page works without this; it's needed once jim saves data.

create schema if not exists jim;
grant usage on schema jim to anon, authenticated, service_role;
alter default privileges in schema jim grant all on tables to service_role;
alter default privileges in schema jim grant all on functions to service_role;
alter default privileges in schema jim grant all on sequences to service_role;

-- Tables come here (workouts, exercises, sets, ...) once the app needs them.
-- Pattern for each: user_id default auth.uid(), RLS on, and policies that use
-- traq.is_approved() so only approved accounts can save.
