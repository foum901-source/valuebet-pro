-- Erinnerungen (Glocke) und Telegram-Verknüpfung pro Gerät. Nur neue Tabellen.
create table if not exists tg_links (device_id uuid primary key, chat_id bigint not null unique, linked_at timestamptz not null default now());
create table if not exists tg_link_codes (code text primary key check (code ~ '^[A-Z0-9]{6}$'), device_id uuid not null, expires_at timestamptz not null);
create table if not exists reminders (device_id uuid not null, fixture_id text not null, minutes int not null check (minutes between 1 and 180), kickoff timestamptz not null, home text, away text, sent_at timestamptz, result_sent_at timestamptz, created_at timestamptz not null default now(), primary key (device_id, fixture_id));
create index if not exists reminders_open on reminders (kickoff) where sent_at is null or result_sent_at is null;
alter table tg_links enable row level security; alter table tg_link_codes enable row level security; alter table reminders enable row level security;
