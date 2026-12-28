-- Resonance anonymous usage stats (v21).
-- Paste this whole file into Supabase → SQL Editor → New query → Run. Safe to run twice.
--
-- What is stored: a random per-install id, the event name, a few counters
-- (e.g. practice minutes, mood), app version, language and time.
-- No account id, name, email, birth data or location.

create table if not exists public.app_events (
  id          bigint generated always as identity primary key,
  device_id   uuid        not null,
  name        text        not null check (char_length(name) between 1 and 40),
  props       jsonb       not null default '{}'::jsonb check (pg_column_size(props) < 2000),
  app_version text        check (char_length(app_version) <= 40),
  locale      text        check (char_length(locale) <= 8),
  created_at  timestamptz not null default now()
);

create index if not exists app_events_device_time on public.app_events (device_id, created_at);
create index if not exists app_events_name_time   on public.app_events (name, created_at);

-- The app may only ADD events. Nobody can read them through the app's key;
-- you read them in the Supabase dashboard (which bypasses these rules).
alter table public.app_events enable row level security;
drop policy if exists "app can insert events" on public.app_events;
create policy "app can insert events" on public.app_events
  for insert to anon, authenticated
  with check (created_at > now() - interval '30 days' and created_at < now() + interval '1 day');


-- ───────────────────────── Handy queries (run any time) ─────────────────────────

-- 1) Daily active installs, last 30 days
-- select date_trunc('day', created_at) as day, count(distinct device_id) as active
-- from app_events where name = 'app_open' and created_at > now() - interval '30 days'
-- group by 1 order by 1;

-- 2) Day-1 and day-7 return rate, by the week people first opened the app
-- with first as (
--   select device_id, min(created_at)::date as d0 from app_events group by 1
-- ), opens as (
--   select distinct device_id, created_at::date as d from app_events where name = 'app_open'
-- )
-- select date_trunc('week', f.d0)::date as cohort_week,
--        count(*) as installs,
--        round(100.0 * count(*) filter (where exists (select 1 from opens o where o.device_id = f.device_id and o.d = f.d0 + 1)) / count(*), 1) as day1_pct,
--        round(100.0 * count(*) filter (where exists (select 1 from opens o where o.device_id = f.device_id and o.d between f.d0 + 6 and f.d0 + 8)) / count(*), 1) as day7_pct
-- from first f group by 1 order by 1;

-- 3) Which screens people open (last 14 days)
-- select props->>'name' as screen, count(*) as views, count(distinct device_id) as people
-- from app_events where name = 'screen' and created_at > now() - interval '14 days'
-- group by 1 order by 2 desc;

-- 4) Practices by type (last 14 days)
-- select props->>'kind' as kind, count(*) as sessions, round(avg((props->>'minutes')::numeric), 1) as avg_min
-- from app_events where name = 'practice_done' and created_at > now() - interval '14 days'
-- group by 1 order by 2 desc;

-- 5) Notification permission answers
-- select props->>'granted' as granted, count(*) from app_events where name = 'notif_permission' group by 1;

-- 6) Paywall views → purchases (last 30 days)
-- select name, count(*), count(distinct device_id) from app_events
-- where name in ('paywall_view', 'purchase') and created_at > now() - interval '30 days' group by 1;
