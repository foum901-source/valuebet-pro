-- V6.2: Antworten und Reaktionen auf Kommentare. Rein ergänzend: keine Spalte und keine Zeile wird gelöscht oder geändert.
-- Einspielen nur nach Noahs Ja (Produktionsdatenbank). Danach schaltet die App Antworten und Reaktionen von selbst frei.
alter table public.comments add column if not exists parent_id uuid null references public.comments(id) on delete cascade;
create index if not exists comments_parent_idx on public.comments(parent_id);
create table if not exists public.comment_reactions (
  comment_id uuid not null references public.comments(id) on delete cascade,
  device_id uuid not null references public.devices(id) on delete cascade,
  emoji text not null check (emoji = any (array['fire','shock','laugh','sad','clap'])),
  created_at timestamptz not null default now(),
  primary key (comment_id, device_id)
);
-- Wie alle Tabellen: Zeilenschutz an, keine Regeln. Nur der Server mit dem geheimen Schlüssel liest und schreibt.
alter table public.comment_reactions enable row level security;
