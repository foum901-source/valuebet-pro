-- Tippspiel (nur Punkte), Profile, Kommentare, Reaktionen, Strafen. Nur neue Tabellen, nichts Bestehendes wird verändert.
create table if not exists profiles (device_id uuid primary key, nick text not null check (char_length(nick) between 2 and 20), created_at timestamptz not null default now());
create unique index if not exists profiles_nick_lower on profiles (lower(nick));
create table if not exists tips (
  device_id uuid not null, fixture_id text not null, pick text not null check (pick in ('H','D','A')),
  prob numeric not null check (prob > 0 and prob <= 1), reason text check (reason is null or char_length(reason) <= 140),
  kickoff timestamptz not null, home text, away text, league text,
  copied_from uuid, created_at timestamptz not null default now(), primary key (device_id, fixture_id));
create index if not exists tips_fixture on tips (fixture_id);
create table if not exists tip_likes (author_id uuid not null, fixture_id text not null, voter_id uuid not null, created_at timestamptz not null default now(), primary key (author_id, fixture_id, voter_id));
create table if not exists comments (id uuid primary key default gen_random_uuid(), fixture_id text not null, device_id uuid not null, body text not null check (char_length(body) between 1 and 300), hidden boolean not null default false, created_at timestamptz not null default now());
create index if not exists comments_fixture on comments (fixture_id, created_at);
create table if not exists comment_reports (comment_id uuid not null, reporter_id uuid not null, created_at timestamptz not null default now(), primary key (comment_id, reporter_id));
create table if not exists reactions (fixture_id text not null, device_id uuid not null, emoji text not null check (emoji in ('fire','shock','laugh','sad','clap')), created_at timestamptz not null default now(), primary key (fixture_id, device_id));
create table if not exists penalties (device_id uuid primary key, strikes int not null default 0, until timestamptz, updated_at timestamptz not null default now());
alter table profiles enable row level security; alter table tips enable row level security; alter table tip_likes enable row level security; alter table comments enable row level security;
alter table comment_reports enable row level security; alter table reactions enable row level security; alter table penalties enable row level security;
