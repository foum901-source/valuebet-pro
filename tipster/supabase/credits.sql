-- Credits werden aus bewerteten Tipps berechnet (nicht gespeichert). Nur Einlösungen werden gespeichert.
create table if not exists redemptions (
  id bigint generated always as identity primary key,
  device_id uuid not null,
  reward_id text not null check (reward_id in ('boost24','rahmen','monat')),
  cost int not null check (cost > 0),
  created_at timestamptz not null default now()
);
create index if not exists redemptions_device on redemptions(device_id);
alter table redemptions enable row level security;
