-- V7 Social und Geschäftsmodell (V7.1 bis V7.3): Profile, Beiträge, Folgen, Freundschaften, Gruppen, Benachrichtigungen, Moderation,
-- Creator-Bewerbungen, Fan Credits (Kontobuch, Einlösen), Premium-Zeiträume, kosmetische Gegenstände, Aktivität und KI-Kosten.
-- Rein ergänzend: Es wird keine Tabelle und keine Zeile gelöscht. Geändert werden nur zwei Regeln:
--   comments.fixture_id darf leer sein (Kommentar gehört dann zu einem Beitrag), und Reaktionen kennen zusätzlich "like".
-- Rückgängig: docs/V7_SOCIAL_DATENBANK_ZURUECK.sql. Geprüft mit tests/v7-social-migration.test.ts (isolierte Postgres-Instanz).
-- Einspielen nur nach Noahs ausdrücklichem Ja (Freigabeliste in docs/V7_FREIGABEN.md).
-- Wie alle Tabellen: Zeilenschutz an, keine Regeln. Nur der Server mit dem geheimen Schlüssel liest und schreibt; Rechte prüft der Server.
-- Identität in der Testphase: das freigegebene Gerät (devices.id). Eine spätere Registrierung hängt Konten an profiles, nicht an jede Tabelle.

-- Profile: bestehende Tabelle erweitern (keine zweite Profiltabelle)
alter table public.profiles add column if not exists bio text null check (bio is null or char_length(bio) <= 280);
alter table public.profiles add column if not exists avatar text null check (avatar is null or avatar ~ '^(c[0-9]):[^\s]{1,8}$');
alter table public.profiles add column if not exists fav_teams text[] not null default '{}' check (cardinality(fav_teams) <= 10);
alter table public.profiles add column if not exists fav_sports text[] not null default '{}' check (cardinality(fav_sports) <= 7);
alter table public.profiles add column if not exists is_private boolean not null default false;
alter table public.profiles add column if not exists tips_public boolean not null default false;
alter table public.profiles add column if not exists role text not null default 'user' check (role in ('user','creator','mod'));
alter table public.profiles add column if not exists notify jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists verified boolean not null default false;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

-- Gruppen
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 50),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  description text null check (description is null or char_length(description) <= 500),
  rules text null check (rules is null or char_length(rules) <= 1000),
  sport text null,
  visibility text not null default 'public' check (visibility in ('public','private','closed')),
  owner_id uuid not null references public.devices(id) on delete restrict,
  avatar text null,
  cover text null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz null
);
create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  device_id uuid not null references public.devices(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','mod','member')),
  status text not null default 'active' check (status in ('active','requested','invited')),
  created_at timestamptz not null default now(),
  primary key (group_id, device_id)
);
create index if not exists group_members_device_idx on public.group_members(device_id);
create table if not exists public.group_invites (
  code text primary key check (code ~ '^[A-Za-z0-9_-]{12,40}$'),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.devices(id) on delete cascade,
  expires_at timestamptz not null,
  max_uses integer not null default 20 check (max_uses between 1 and 500),
  uses integer not null default 0 check (uses >= 0)
);

-- Umfragen und Fan-Duelle: bestehende Tabelle polls erweitern (keine zweite Umfragetabelle)
alter table public.polls add column if not exists created_by uuid null references public.devices(id) on delete set null;
alter table public.polls add column if not exists group_id uuid null references public.groups(id) on delete cascade;
alter table public.polls add column if not exists closes_at timestamptz null;
alter table public.polls add column if not exists fixture_id text null;
alter table public.polls add column if not exists claim text null check (claim is null or claim in ('H','D','A'));
alter table public.polls add column if not exists result text null check (result is null or result in ('H','D','A','void'));
alter table public.polls add column if not exists settled_at timestamptz null;

-- Beiträge (auch Gruppenbeiträge über group_id: keine eigene Tabelle group_posts)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid null references public.devices(id) on delete set null,
  is_app boolean not null default false,
  kind text not null default 'text' check (kind in ('text','prognose','analyse','umfrage','hot_take','bewertung','spielerbewertung','vergleich','reaktion','frage')),
  body text not null check (char_length(body) between 1 and 2000),
  group_id uuid null references public.groups(id) on delete cascade,
  poll_id uuid null references public.polls(id) on delete set null,
  ref_fixture text null,
  ref_team text null,
  ref_league text null,
  pinned boolean not null default false,
  hidden boolean not null default false,
  edited_at timestamptz null,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  check (is_app or author_id is not null or deleted_at is not null)
);
create index if not exists posts_created_idx on public.posts(created_at desc);
create index if not exists posts_author_idx on public.posts(author_id, created_at desc);
create index if not exists posts_group_idx on public.posts(group_id, created_at desc);
create index if not exists posts_fixture_idx on public.posts(ref_fixture);
create table if not exists public.post_reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  device_id uuid not null references public.devices(id) on delete cascade,
  emoji text not null check (emoji = any (array['like','fire','shock','laugh','sad','clap'])),
  created_at timestamptz not null default now(),
  primary key (post_id, device_id)
);
create index if not exists post_reactions_device_idx on public.post_reactions(device_id);
create table if not exists public.saves (
  device_id uuid not null references public.devices(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (device_id, post_id)
);

-- Kommentare: dieselbe Tabelle für Spiele und Beiträge (genau eins von beiden)
alter table public.comments alter column fixture_id drop not null;
alter table public.comments add column if not exists post_id uuid null references public.posts(id) on delete cascade;
alter table public.comments add column if not exists edited_at timestamptz null;
alter table public.comments add column if not exists deleted_at timestamptz null;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'comments_target_check') then
    alter table public.comments add constraint comments_target_check check ((fixture_id is not null) <> (post_id is not null));
  end if;
end $$;
create index if not exists comments_post_idx on public.comments(post_id, created_at);
create index if not exists comments_fixture_idx on public.comments(fixture_id, created_at);
-- Gefällt mir auch bei Kommentaren
alter table public.comment_reactions drop constraint if exists comment_reactions_emoji_check;
alter table public.comment_reactions add constraint comment_reactions_emoji_check check (emoji = any (array['like','fire','shock','laugh','sad','clap']));

-- Folgen, Freundschaften, Blockieren und Stummschalten
create table if not exists public.follows (
  follower_id uuid not null references public.devices(id) on delete cascade,
  followee_id uuid not null references public.devices(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index if not exists follows_followee_idx on public.follows(followee_id);
create table if not exists public.friendships (
  low_id uuid not null references public.devices(id) on delete cascade,
  high_id uuid not null references public.devices(id) on delete cascade,
  requested_by uuid not null references public.devices(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz null,
  primary key (low_id, high_id),
  check (low_id < high_id),
  check (requested_by in (low_id, high_id))
);
create index if not exists friendships_high_idx on public.friendships(high_id);
create table if not exists public.blocks (
  blocker_id uuid not null references public.devices(id) on delete cascade,
  blocked_id uuid not null references public.devices(id) on delete cascade,
  kind text not null default 'block' check (kind in ('block','mute')),
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id, kind),
  check (blocker_id <> blocked_id)
);
create index if not exists blocks_blocked_idx on public.blocks(blocked_id);

-- Aktivitätszentrum: gleiche ungelesene Meldungen werden über group_key gebündelt (count zählt hoch)
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  device_id uuid not null references public.devices(id) on delete cascade,
  kind text not null check (kind in ('reply','reaction','mention','follow','friend_request','friend_accept','group_invite','group_request','group_post','duel_result','tip_result','creator_post','moderation')),
  actor_id uuid null references public.devices(id) on delete set null,
  target_type text not null check (target_type in ('post','comment','profile','group','poll','fixture','application')),
  target_id text not null,
  group_key text not null,
  count integer not null default 1 check (count >= 1),
  read_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists notifications_unread_key on public.notifications(device_id, group_key) where read_at is null;
create index if not exists notifications_device_idx on public.notifications(device_id, updated_at desc);

-- Meldungen und Moderation (eine Tabelle für alle Inhalte; comment_reports bleibt unverändert bestehen)
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  target_type text not null check (target_type in ('comment','post','profile','group')),
  target_id text not null,
  reporter_id uuid not null references public.devices(id) on delete cascade,
  reason text null check (reason is null or char_length(reason) <= 300),
  status text not null default 'open' check (status in ('open','done','rejected')),
  decided_by uuid null references public.devices(id) on delete set null,
  decided_at timestamptz null,
  created_at timestamptz not null default now(),
  unique (target_type, target_id, reporter_id)
);
create index if not exists reports_open_idx on public.reports(status, created_at);
create table if not exists public.moderation_logs (
  id bigint generated always as identity primary key,
  actor_id uuid null references public.devices(id) on delete set null,
  action text not null check (char_length(action) between 2 and 40),
  target_type text not null,
  target_id text not null,
  reason text null check (reason is null or char_length(reason) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists moderation_logs_created_idx on public.moderation_logs(created_at desc);

-- Creator-Bewerbungen
create table if not exists public.creator_applications (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.devices(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  sport text not null check (char_length(sport) between 2 and 60),
  channel text null check (channel is null or char_length(channel) <= 200),
  sample text not null check (char_length(sample) between 20 and 2000),
  wish text null check (wish is null or char_length(wish) <= 500),
  contact text not null check (char_length(contact) between 3 and 120),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  note text null check (note is null or char_length(note) <= 300),
  decided_by uuid null references public.devices(id) on delete set null,
  decided_at timestamptz null,
  created_at timestamptz not null default now()
);
create unique index if not exists creator_applications_pending_key on public.creator_applications(device_id) where status = 'pending';

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_invites enable row level security;
alter table public.posts enable row level security;
alter table public.post_reactions enable row level security;
alter table public.saves enable row level security;
alter table public.follows enable row level security;
alter table public.friendships enable row level security;
alter table public.blocks enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.moderation_logs enable row level security;
alter table public.creator_applications enable row level security;

-- Fan Credits (V7.3): Kontobuch ist die einzige Wahrheit. Jede Buchung hat einen eindeutigen Schlüssel (keine doppelte Gutschrift).
-- Preise und Belohnungen stehen zentral in lib/economy.ts; die Datenbank erzwingt nur Kontostand, Tageslimit und Eindeutigkeit.
create table if not exists public.credit_ledger (
  id bigint generated always as identity primary key,
  device_id uuid not null references public.devices(id) on delete cascade,
  delta integer not null check (delta <> 0 and delta between -100000 and 100000),
  reason text not null check (char_length(reason) between 2 and 40),
  ref text null check (ref is null or char_length(ref) <= 120),
  idem_key text not null unique check (char_length(idem_key) between 3 and 160),
  created_at timestamptz not null default now()
);
create index if not exists credit_ledger_device_idx on public.credit_ledger(device_id, created_at desc);
-- Premium-Zeiträume (getrennt von Rollen; Premium gibt nie Verwaltungsrechte)
create table if not exists public.entitlements (
  id bigint generated always as identity primary key,
  device_id uuid not null references public.devices(id) on delete cascade,
  kind text not null default 'premium' check (kind in ('premium','analysis')),
  source text not null check (source in ('credits','trial','paid','admin')),
  ref text null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists entitlements_device_idx on public.entitlements(device_id, ends_at desc);
-- Kosmetische Gegenstände (Rahmen, Abzeichen, Designs), optional mit Ablauf
create table if not exists public.user_items (
  device_id uuid not null references public.devices(id) on delete cascade,
  item_id text not null check (item_id ~ '^[a-z0-9_-]{2,40}$'),
  acquired_at timestamptz not null default now(),
  expires_at timestamptz null,
  equipped boolean not null default false,
  primary key (device_id, item_id)
);
-- Betreiber-Zahlen ohne Inhalte: aktive Tage je Gerät und KI-Verbrauch
create table if not exists public.activity_days (
  device_id uuid not null references public.devices(id) on delete cascade,
  day date not null,
  primary key (device_id, day)
);
create index if not exists activity_days_day_idx on public.activity_days(day);
create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  day date not null default current_date,
  feature text not null check (char_length(feature) between 2 and 40),
  model text not null check (char_length(model) between 2 and 80),
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  cost_micro_eur bigint not null default 0 check (cost_micro_eur >= 0),
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_day_idx on public.ai_usage(day);

-- Gutschrift mit Tageslimit je Grund, atomar und ohne doppelte Buchung. Ergebnis: true = gebucht, false = Limit erreicht oder schon gebucht.
create or replace function public.award_credits(p_device uuid, p_delta integer, p_reason text, p_ref text, p_key text, p_daily_cap integer)
returns boolean language plpgsql set search_path = public as $$
declare used integer;
begin
  if p_delta <= 0 then raise exception 'Gutschrift muss positiv sein'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_device::text, 7));
  if exists (select 1 from credit_ledger where idem_key = p_key) then return false; end if;
  select coalesce(sum(delta), 0) into used from credit_ledger where device_id = p_device and reason = p_reason and delta > 0 and created_at >= date_trunc('day', now());
  if p_daily_cap is not null and used + p_delta > p_daily_cap then return false; end if;
  insert into credit_ledger(device_id, delta, reason, ref, idem_key) values (p_device, p_delta, p_reason, p_ref, p_key);
  return true;
end $$;
-- Einlösen: prüft den Kontostand und bucht in einer Sperre (kein doppeltes Ausgeben). Premium-Tage verlängern immer ab dem spätesten bestehenden Ende,
-- also nie eine Verkürzung bestehender Zugänge. Ergebnis als json: ok, balance, text.
create or replace function public.redeem_credits(p_device uuid, p_item text, p_cost integer, p_key text, p_premium_days integer, p_item_days integer)
returns json language plpgsql set search_path = public as $$
declare bal integer; start_at timestamptz;
begin
  if p_cost <= 0 then raise exception 'Preis muss positiv sein'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_device::text, 7));
  if exists (select 1 from credit_ledger where idem_key = p_key) then
    return json_build_object('ok', true, 'repeat', true, 'balance', (select coalesce(sum(delta),0) from credit_ledger where device_id = p_device));
  end if;
  select coalesce(sum(delta), 0) into bal from credit_ledger where device_id = p_device;
  if bal < p_cost then return json_build_object('ok', false, 'balance', bal, 'text', 'Nicht genug Credits'); end if;
  if p_premium_days is null and exists (select 1 from user_items where device_id = p_device and item_id = p_item and (expires_at is null or expires_at > now())) then
    return json_build_object('ok', false, 'balance', bal, 'text', 'Schon vorhanden');
  end if;
  insert into credit_ledger(device_id, delta, reason, ref, idem_key) values (p_device, -p_cost, 'redeem', p_item, p_key);
  if p_premium_days is not null then
    select greatest(now(), coalesce(max(ends_at), now())) into start_at from entitlements where device_id = p_device and kind = 'premium';
    insert into entitlements(device_id, kind, source, ref, starts_at, ends_at) values (p_device, 'premium', 'credits', p_item, start_at, start_at + make_interval(days => p_premium_days));
  else
    insert into user_items(device_id, item_id, expires_at) values (p_device, p_item, case when p_item_days is null then null else now() + make_interval(days => p_item_days) end)
      on conflict (device_id, item_id) do update set acquired_at = now(), expires_at = excluded.expires_at;
  end if;
  return json_build_object('ok', true, 'balance', bal - p_cost);
end $$;
revoke all on function public.award_credits(uuid, integer, text, text, text, integer) from public;
revoke all on function public.redeem_credits(uuid, text, integer, text, integer, integer) from public;
do $$ begin
  -- Supabase vergibt neue Funktionen per Voreinstellung an anon und authenticated: ausdrücklich entziehen.
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.award_credits(uuid, integer, text, text, text, integer) from anon, authenticated;
    revoke all on function public.redeem_credits(uuid, text, integer, text, integer, integer) from anon, authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.award_credits(uuid, integer, text, text, text, integer) to service_role;
    grant execute on function public.redeem_credits(uuid, text, integer, text, integer, integer) to service_role;
  end if;
end $$;
alter table public.credit_ledger enable row level security;
alter table public.entitlements enable row level security;
alter table public.user_items enable row level security;
alter table public.activity_days enable row level security;
alter table public.ai_usage enable row level security;
