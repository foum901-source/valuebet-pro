-- V6.2: Antworten und Reaktionen auf Kommentare. Rein ergänzend: keine Spalte und keine Zeile wird gelöscht oder geändert.
-- Freigegeben von Noah am 21.12.2026 (V7.1). Rückgängig: docs/V62_DATENBANK_ZURUECK.sql.
-- Löschverhalten (geprüft in tests/v71-migration.test.ts mit einer isolierten Postgres-Instanz):
--   Ein Kommentar mit Antworten lässt sich nicht hart löschen (on delete restrict), damit nie die Antworten anderer Personen stillschweigend verschwinden.
--   Die App löscht ohnehin nicht hart, sie blendet aus (hidden). Reaktionen hängen am Kommentar und am Gerät und verschwinden mit ihnen.
alter table public.comments add column if not exists parent_id uuid null references public.comments(id) on delete restrict;
create index if not exists comments_parent_idx on public.comments(parent_id);
create table if not exists public.comment_reactions (
  comment_id uuid not null references public.comments(id) on delete cascade,
  device_id uuid not null references public.devices(id) on delete cascade,
  emoji text not null check (emoji = any (array['fire','shock','laugh','sad','clap'])),
  created_at timestamptz not null default now(),
  primary key (comment_id, device_id)
);
create index if not exists comment_reactions_device_idx on public.comment_reactions(device_id);
-- Wie alle Tabellen: Zeilenschutz an, keine Regeln. Nur der Server mit dem geheimen Schlüssel liest und schreibt.
alter table public.comment_reactions enable row level security;
