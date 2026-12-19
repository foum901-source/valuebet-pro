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

-- Host-Fragen (angelegt am 19.12.2026 zusammen mit votes)
create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) between 3 and 140),
  options text[] not null check (array_length(options, 1) between 2 and 4),
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.polls enable row level security;
create table if not exists public.poll_votes (
  poll_id uuid not null references public.polls(id) on delete cascade,
  device_id uuid not null references public.devices(id) on delete cascade,
  option_idx int not null check (option_idx between 0 and 3),
  created_at timestamptz not null default now(),
  primary key (poll_id, device_id)
);
alter table public.poll_votes enable row level security;
