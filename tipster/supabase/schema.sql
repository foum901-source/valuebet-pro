-- Schritt 2/3: Tabellen für echte Daten. Noch nicht angewendet.
create table leagues (id text primary key, country text not null, name text not null);
create table matches (id text primary key, league_id text references leagues(id), home text not null, away text not null, kickoff timestamptz not null, result_home int, result_away int);
create table tips (
  id uuid primary key default gen_random_uuid(), match_id text references matches(id) on delete cascade,
  market text not null, pick text not null, prob numeric not null check (prob>0 and prob<1), odds numeric not null,
  confidence text not null, reasoning text, sources jsonb default '[]', model text, created_at timestamptz default now(),
  outcome text check (outcome in ('won','lost','void')) -- wird nach dem Spiel gesetzt: Basis der Lernschleife (Schritt 7)
);
create index on tips(match_id); create index on tips(created_at);
alter table leagues enable row level security; alter table matches enable row level security; alter table tips enable row level security;
create policy "read all" on leagues for select using (true); create policy "read all" on matches for select using (true); create policy "read all" on tips for select using (true);
