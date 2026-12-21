-- Macht docs/V62_DATENBANK.sql rückgängig. Achtung: löscht alle Reaktionen auf Kommentare und die Zuordnung von Antworten
-- (Antworten bleiben als Kommentare erhalten). Nur nach Noahs ausdrücklichem Ja ausführen.
drop table if exists public.comment_reactions;
drop index if exists public.comments_parent_idx;
alter table public.comments drop column if exists parent_id;
