-- ValueBet Pro – Grundschema
-- Alle Tabellen liegen im Schema `vbp`. Es wird von keiner öffentlichen
-- Daten-API (z. B. Supabase PostgREST) ausgeliefert; zusätzlich ist Row Level
-- Security auf jeder Tabelle aktiv und es gibt keine Policies. Zugriff hat damit
-- ausschließlich der Server der App über seine eigene Datenbankverbindung.

create schema if not exists vbp;

-- ───────────────────────────── Identität ─────────────────────────────

create table vbp.users (
  id              uuid primary key default gen_random_uuid(),
  username        text not null,
  username_lower  text not null unique,
  display_name    text not null,
  role            text not null default 'member' check (role in ('admin', 'member')),
  password_hash   text,                         -- null, bis die Einladung angenommen wurde
  avatar_color    text not null default '#00E6A0',
  avatar_image    text,                         -- kleine Data-URL (max. ~60 kB), optional
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  disabled_at     timestamptz,
  version         integer not null default 1,
  check (char_length(username) between 3 and 32),
  check (char_length(display_name) between 1 and 60)
);

create table vbp.sessions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references vbp.users(id) on delete cascade,
  token_hash    text not null unique,           -- SHA-256 des zufälligen Tokens; das Token selbst liegt nur im Cookie
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now(),
  expires_at    timestamptz not null,
  revoked_at    timestamptz,
  user_agent    text,
  ip_hash       text
);
create index sessions_user_idx on vbp.sessions (user_id, expires_at);

create table vbp.invites (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references vbp.users(id) on delete cascade,
  token_hash  text not null unique,
  purpose     text not null default 'invite' check (purpose in ('invite', 'reset')),
  created_by  uuid references vbp.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  used_at     timestamptz
);

create table vbp.login_attempts (
  id        bigint generated always as identity primary key,
  key       text not null,                      -- 'u:<username_lower>' oder 'ip:<hash>'
  success   boolean not null,
  at        timestamptz not null default now()
);
create index login_attempts_key_idx on vbp.login_attempts (key, at desc);

create table vbp.audit_log (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  actor_id    uuid references vbp.users(id) on delete set null,
  action      text not null,
  entity      text,
  entity_id   text,
  detail      jsonb not null default '{}'::jsonb
);
create index audit_log_at_idx on vbp.audit_log (at desc);

-- ───────────────────────────── Einstellungen ─────────────────────────────

create table vbp.user_settings (
  user_id     uuid primary key references vbp.users(id) on delete cascade,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  version     integer not null default 1
);

create table vbp.app_settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references vbp.users(id) on delete set null
);

-- Vom Server erzeugte Schlüssel (z. B. HMAC, Web-Push). Werden nie ausgeliefert.
create table vbp.secrets (
  key         text primary key,
  value       text not null,
  created_at  timestamptz not null default now()
);

-- ───────────────────────────── Stammdaten Sport ─────────────────────────────

create table vbp.competitions (
  id            text primary key,               -- kanonisch, z. B. 'ger.1'
  name          text not null,
  short_name    text,
  country       text,
  sport         text not null default 'football',
  kind          text not null default 'league' check (kind in ('league', 'cup', 'international', 'friendly')),
  tier          integer,
  logo_url      text,
  provider_ids  jsonb not null default '{}'::jsonb,
  enabled       boolean not null default true,
  sort          integer not null default 1000
);

create table vbp.teams (
  id            text primary key,               -- kanonisch, z. B. 'espn:132'
  name          text not null,
  short_name    text,
  abbr          text,
  country       text,
  logo_url      text,
  squad_kind    text not null default 'men' check (squad_kind in ('men', 'women', 'youth', 'reserve')),
  provider_ids  jsonb not null default '{}'::jsonb,
  updated_at    timestamptz not null default now()
);

create table vbp.team_aliases (
  alias_norm  text not null,
  team_id     text not null references vbp.teams(id) on delete cascade,
  source      text not null default 'auto',
  primary key (alias_norm, team_id)
);

create table vbp.matches (
  id               text primary key,            -- kanonisch, z. B. 'espn:ger.1:712345'
  competition_id   text not null,
  season           text,
  round            text,
  kickoff          timestamptz not null,
  phase            text not null default 'scheduled'
                   check (phase in ('scheduled', 'live', 'halftime', 'finished', 'postponed', 'cancelled', 'suspended', 'unknown')),
  minute           integer,
  added_time       integer,
  home_team_id     text not null,
  away_team_id     text not null,
  home_name        text not null,
  away_name        text not null,
  home_score       integer,
  away_score       integer,
  ht_home_score    integer,
  ht_away_score    integer,
  decided_by       text check (decided_by in ('regular', 'extra_time', 'penalties')),
  venue            text,
  provider         text not null,
  provider_ids     jsonb not null default '{}'::jsonb,
  source_updated_at timestamptz,
  updated_at       timestamptz not null default now()
);
create index matches_kickoff_idx on vbp.matches (kickoff);
create index matches_comp_kickoff_idx on vbp.matches (competition_id, kickoff);
create index matches_home_idx on vbp.matches (home_team_id, kickoff desc);
create index matches_away_idx on vbp.matches (away_team_id, kickoff desc);

create table vbp.match_events (
  id            bigint generated always as identity primary key,
  match_id      text not null,
  minute        integer,
  added_time    integer,
  type          text not null,                  -- goal, own_goal, penalty_goal, penalty_missed, yellow, second_yellow, red, substitution, var, period
  side          text check (side in ('home', 'away')),
  player        text,
  player_related text,
  detail        jsonb not null default '{}'::jsonb,
  provider      text not null,
  provider_key  text not null,
  created_at    timestamptz not null default now(),
  unique (match_id, provider, provider_key)
);
create index match_events_match_idx on vbp.match_events (match_id, minute);

-- Zeitreihe der Live-Statistiken (Grundlage für Momentum und 5/10/15-Minuten-Vergleiche).
create table vbp.match_stat_snapshots (
  match_id     text not null,
  provider     text not null,
  captured_at  timestamptz not null default now(),
  minute       integer,
  stats        jsonb not null,
  primary key (match_id, provider, captured_at)
);

-- ───────────────────────────── Quoten ─────────────────────────────

create table vbp.odds_snapshots (
  id           bigint generated always as identity primary key,
  match_id     text not null,
  provider     text not null,                   -- 'oddsapi', 'manual', ...
  bookmaker    text not null,
  market       text not null,                   -- '1x2', 'ou', 'btts', 'ah', 'dc', 'dnb'
  selection    text not null,                   -- 'home', 'draw', 'away', 'over', 'under', 'yes', 'no', ...
  line         numeric(6, 2),
  price        numeric(9, 3) not null check (price > 1),
  captured_at  timestamptz not null default now(),
  is_manual    boolean not null default false,
  entered_by   uuid references vbp.users(id) on delete set null
);
create index odds_match_idx on vbp.odds_snapshots (match_id, market, captured_at desc);
create index odds_captured_idx on vbp.odds_snapshots (captured_at desc);

-- ───────────────────────────── Modelle ─────────────────────────────

create table vbp.model_versions (
  id            text primary key,               -- z. B. 'fb-dc-1.0.0'
  sport         text not null default 'football',
  description   text not null,
  params        jsonb not null default '{}'::jsonb,
  status        text not null default 'candidate' check (status in ('candidate', 'active', 'retired')),
  validation    jsonb,
  validated_at  timestamptz,
  created_at    timestamptz not null default now()
);

-- Unveränderliches Prognose-Protokoll. Nur das spätere Ergebnis darf nachgetragen werden.
create table vbp.predictions (
  id              uuid primary key default gen_random_uuid(),
  match_id        text not null,
  model_version   text not null references vbp.model_versions(id),
  created_at      timestamptz not null default now(),
  kickoff         timestamptz not null,
  competition_id  text not null,
  inputs          jsonb not null,
  inputs_hash     text not null,
  sources         jsonb not null default '[]'::jsonb,
  probabilities   jsonb not null,
  data_quality    jsonb not null default '{}'::jsonb,
  sample_size     integer,
  market_snapshot jsonb,
  outcome         jsonb,
  settled_at      timestamptz,
  unique (match_id, model_version, inputs_hash)
);
create index predictions_match_idx on vbp.predictions (match_id, created_at desc);
create index predictions_comp_idx on vbp.predictions (competition_id, kickoff);

create function vbp.predictions_immutable() returns trigger
language plpgsql as $$
begin
  if old.outcome is not null then
    raise exception 'Prognose % ist abgeschlossen und unveränderlich', old.id;
  end if;
  if new.id is distinct from old.id
     or new.match_id is distinct from old.match_id
     or new.model_version is distinct from old.model_version
     or new.created_at is distinct from old.created_at
     or new.kickoff is distinct from old.kickoff
     or new.competition_id is distinct from old.competition_id
     or new.inputs is distinct from old.inputs
     or new.inputs_hash is distinct from old.inputs_hash
     or new.sources is distinct from old.sources
     or new.probabilities is distinct from old.probabilities
     or new.data_quality is distinct from old.data_quality
     or new.sample_size is distinct from old.sample_size
     or new.market_snapshot is distinct from old.market_snapshot then
    raise exception 'Prognose % ist unveränderlich; nur das Ergebnis darf nachgetragen werden', old.id;
  end if;
  return new;
end;
$$;

create trigger predictions_immutable_trg
before update on vbp.predictions
for each row execute function vbp.predictions_immutable();

create function vbp.predictions_no_delete() returns trigger
language plpgsql as $$
begin
  raise exception 'Prognosen werden nicht gelöscht';
end;
$$;

create trigger predictions_no_delete_trg
before delete on vbp.predictions
for each row execute function vbp.predictions_no_delete();

-- ───────────────────────────── KI ─────────────────────────────

create table vbp.ai_outputs (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null,                  -- 'match_analysis', 'briefing', 'news_summary', 'live_note', ...
  scope_key     text not null,                  -- z. B. Match-ID oder 'briefing:morning:2026-12-18'
  user_id       uuid references vbp.users(id) on delete cascade,   -- null = für alle vier sichtbar
  provider      text not null,
  model         text not null,
  inputs_hash   text not null,
  content       jsonb not null,
  sources       jsonb not null default '[]'::jsonb,
  tokens_in     integer,
  tokens_out    integer,
  cost_micro_usd bigint,
  created_at    timestamptz not null default now(),
  expires_at    timestamptz
);
create index ai_outputs_scope_idx on vbp.ai_outputs (kind, scope_key, created_at desc);

create table vbp.ai_usage (
  id            bigint generated always as identity primary key,
  at            timestamptz not null default now(),
  user_id       uuid references vbp.users(id) on delete set null,
  provider      text not null,
  model         text not null,
  task          text not null,
  tokens_in     integer,
  tokens_out    integer,
  cost_micro_usd bigint,
  ok            boolean not null,
  latency_ms    integer,
  error_code    text
);
create index ai_usage_at_idx on vbp.ai_usage (at desc);

create table vbp.chat_threads (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references vbp.users(id) on delete cascade,
  title       text not null default 'Neue Unterhaltung',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index chat_threads_user_idx on vbp.chat_threads (user_id, updated_at desc);

create table vbp.chat_messages (
  id          bigint generated always as identity primary key,
  thread_id   uuid not null references vbp.chat_threads(id) on delete cascade,
  role        text not null check (role in ('user', 'assistant')),
  content     text not null,
  meta        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index chat_messages_thread_idx on vbp.chat_messages (thread_id, id);

-- ───────────────────────────── Nachrichten ─────────────────────────────

create table vbp.news_items (
  id            text primary key,               -- stabiler Hash der URL
  source        text not null,
  source_url    text not null,
  title         text not null,
  summary       text,
  url           text not null,
  image_url     text,
  lang          text not null default 'de',
  category      text not null default 'allgemein',
  published_at  timestamptz,
  fetched_at    timestamptz not null default now(),
  dedupe_key    text not null,
  team_ids      text[] not null default '{}',
  confirmation  text not null default 'reported' check (confirmation in ('official', 'reported', 'rumour'))
);
create index news_published_idx on vbp.news_items (published_at desc);
create index news_dedupe_idx on vbp.news_items (dedupe_key);

-- ───────────────────────────── Persönlicher Bereich ─────────────────────────────

create table vbp.bets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references vbp.users(id) on delete cascade,
  kind          text not null default 'single' check (kind in ('single', 'combo')),
  placed_at     timestamptz not null default now(),
  stake_cents   bigint not null check (stake_cents > 0),
  total_odds    numeric(12, 3) not null check (total_odds > 1),
  status        text not null default 'open'
                check (status in ('open', 'won', 'lost', 'void', 'cashout', 'half_won', 'half_lost', 'refunded')),
  payout_cents  bigint check (payout_cents >= 0),
  bookmaker     text,
  category      text,
  note          text,
  source        text not null default 'manual' check (source in ('manual', 'match', 'csv', 'screenshot', 'legacy')),
  settled_at    timestamptz,
  settled_by    text check (settled_by in ('auto', 'manual')),
  needs_review  boolean not null default false,
  review_reason text,
  legacy_id     text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  version       integer not null default 1,
  unique (user_id, legacy_id)
);
create index bets_user_idx on vbp.bets (user_id, placed_at desc);
create index bets_open_idx on vbp.bets (status) where status = 'open';

create table vbp.bet_legs (
  id            uuid primary key default gen_random_uuid(),
  bet_id        uuid not null references vbp.bets(id) on delete cascade,
  sort          integer not null default 0,
  match_id      text,
  event_label   text not null,
  competition   text,
  kickoff       timestamptz,
  market        text not null default 'other',
  selection     text not null,
  line          numeric(6, 2),
  odds          numeric(9, 3) not null check (odds > 1),
  status        text not null default 'open'
                check (status in ('open', 'won', 'lost', 'void', 'half_won', 'half_lost')),
  model_probability numeric(7, 6),
  own_probability   numeric(7, 6),
  closing_odds      numeric(9, 3)
);
create index bet_legs_bet_idx on vbp.bet_legs (bet_id, sort);
create index bet_legs_match_idx on vbp.bet_legs (match_id);

create table vbp.bankroll_transactions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references vbp.users(id) on delete cascade,
  at            timestamptz not null default now(),
  type          text not null check (type in ('start', 'deposit', 'withdrawal', 'adjustment')),
  amount_cents  bigint not null,
  note          text,
  created_at    timestamptz not null default now()
);
create index bankroll_tx_user_idx on vbp.bankroll_transactions (user_id, at);

create table vbp.budget_limits (
  user_id      uuid not null references vbp.users(id) on delete cascade,
  period       text not null check (period in ('day', 'week', 'month')),
  kind         text not null check (kind in ('stake', 'loss')),
  limit_cents  bigint not null check (limit_cents > 0),
  active       boolean not null default true,
  updated_at   timestamptz not null default now(),
  primary key (user_id, period, kind)
);

create table vbp.favorites (
  user_id     uuid not null references vbp.users(id) on delete cascade,
  kind        text not null check (kind in ('team', 'competition', 'match')),
  ref_id      text not null,
  label       text not null,
  logo_url    text,
  created_at  timestamptz not null default now(),
  primary key (user_id, kind, ref_id)
);

create table vbp.watchlist (
  id          uuid primary key default gen_random_uuid(),
  scope       text not null check (scope in ('personal', 'team')),
  user_id     uuid not null references vbp.users(id) on delete cascade,
  match_id    text not null,
  label       text not null,
  kickoff     timestamptz,
  note        text,
  created_at  timestamptz not null default now()
);
create unique index watchlist_personal_uq on vbp.watchlist (user_id, match_id) where scope = 'personal';
create unique index watchlist_team_uq on vbp.watchlist (match_id) where scope = 'team';

-- ───────────────────────────── Team ─────────────────────────────

create table vbp.comments (
  id          uuid primary key default gen_random_uuid(),
  match_id    text,
  author_id   uuid not null references vbp.users(id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 4000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  version     integer not null default 1
);
create index comments_match_idx on vbp.comments (match_id, created_at);

create table vbp.notes (
  id          uuid primary key default gen_random_uuid(),
  scope       text not null check (scope in ('personal', 'team')),
  author_id   uuid not null references vbp.users(id) on delete cascade,
  match_id    text,
  title       text not null default '',
  body        text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  updated_by  uuid references vbp.users(id) on delete set null,
  version     integer not null default 1
);
create index notes_scope_idx on vbp.notes (scope, match_id, updated_at desc);

create table vbp.estimates (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references vbp.users(id) on delete cascade,
  match_id    text not null,
  market      text not null default '1x2',
  probabilities jsonb not null,
  comment     text,
  shared      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, match_id, market)
);

create table vbp.activity (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  actor_id    uuid references vbp.users(id) on delete cascade,
  verb        text not null,
  object_kind text not null,
  object_id   text,
  match_id    text,
  summary     text not null
);
create index activity_at_idx on vbp.activity (at desc);

-- ───────────────────────────── Benachrichtigungen ─────────────────────────────

create table vbp.notifications (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references vbp.users(id) on delete cascade,
  kind        text not null,
  title       text not null,
  body        text,
  url         text,
  dedupe_key  text not null,
  created_at  timestamptz not null default now(),
  read_at     timestamptz,
  unique (user_id, dedupe_key)
);
create index notifications_user_idx on vbp.notifications (user_id, created_at desc);

create table vbp.push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references vbp.users(id) on delete cascade,
  endpoint     text not null unique,
  p256dh       text not null,
  auth         text not null,
  user_agent   text,
  created_at   timestamptz not null default now(),
  last_ok_at   timestamptz,
  failed_count integer not null default 0
);

-- ───────────────────────────── Infrastruktur ─────────────────────────────

-- Dauerhafter, von allen vier Nutzern geteilter Cache für externe Abfragen.
create table vbp.cache_entries (
  key          text primary key,
  provider     text not null,
  value        jsonb not null,
  fetched_at   timestamptz not null default now(),
  expires_at   timestamptz not null,           -- danach wird neu geladen
  stale_until  timestamptz not null            -- bis dahin darf der alte Wert als VERALTET gezeigt werden
);
create index cache_stale_idx on vbp.cache_entries (stale_until);

create table vbp.api_usage (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  provider    text not null,
  endpoint    text not null,
  cost_units  integer not null default 1,
  ok          boolean not null,
  status      integer,
  latency_ms  integer,
  remaining   integer,
  note        text
);
create index api_usage_provider_idx on vbp.api_usage (provider, at desc);

create table vbp.provider_state (
  provider        text primary key,
  circuit         text not null default 'closed' check (circuit in ('closed', 'open', 'half_open')),
  failures        integer not null default 0,
  cooldown_until  timestamptz,
  last_ok_at      timestamptz,
  last_error_at   timestamptz,
  last_error      text,
  quota_remaining integer,
  quota_used      integer,
  quota_checked_at timestamptz,
  updated_at      timestamptz not null default now()
);

create table vbp.locks (
  key         text primary key,
  holder      text not null,
  expires_at  timestamptz not null
);

create table vbp.briefings (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null,                   -- morning, midday, evening, live, closing, weekly, monthly
  for_date     date not null,
  user_id      uuid references vbp.users(id) on delete cascade,
  inputs_hash  text not null,
  content      jsonb not null,
  provider     text,
  model        text,
  created_at   timestamptz not null default now()
);
create index briefings_lookup_idx on vbp.briefings (kind, for_date, user_id, created_at desc);

-- ───────────────────────────── Zugriffsschutz ─────────────────────────────

do $$
declare
  t record;
begin
  for t in select tablename from pg_tables where schemaname = 'vbp' loop
    execute format('alter table vbp.%I enable row level security', t.tablename);
  end loop;

  -- Supabase legt die Rollen `anon` und `authenticated` an. Sie dürfen dieses Schema nicht sehen.
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on schema vbp from anon';
    execute 'revoke all on all tables in schema vbp from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on schema vbp from authenticated';
    execute 'revoke all on all tables in schema vbp from authenticated';
  end if;
end;
$$;
