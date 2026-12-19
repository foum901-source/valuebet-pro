-- Community-Abstimmung (additiv, nichts wird veraendert oder geloescht). Zugriff nur serverseitig ueber den Secret-Key.
create table if not exists public.votes (
  device_id uuid not null references public.devices(id) on delete cascade,
  fixture_id text not null,
  pick text not null check (pick in ('H','D','A')),
  is_host boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (device_id, fixture_id)
);
create index if not exists votes_fixture_idx on public.votes (fixture_id);
alter table public.votes enable row level security;
