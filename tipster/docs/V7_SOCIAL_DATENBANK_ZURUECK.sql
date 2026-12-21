-- Macht docs/V7_SOCIAL_DATENBANK.sql rückgängig. Achtung: löscht alle Beiträge, Gruppen, Folgen, Freundschaften, Benachrichtigungen,
-- Meldungen, Creator-Bewerbungen, Credits, Premium-Zeiträume und Gegenstände. Nur nach Noahs ausdrücklichem Ja ausführen.
-- Kommentare zu Beiträgen werden vorher gelöscht, weil comments.fixture_id danach wieder Pflicht ist.
drop function if exists public.redeem_credits(uuid, text, integer, text, integer, integer);
drop function if exists public.award_credits(uuid, integer, text, text, text, integer);
drop table if exists public.ai_usage, public.activity_days, public.user_items, public.entitlements, public.credit_ledger;
drop table if exists public.creator_applications, public.moderation_logs, public.reports, public.notifications, public.blocks, public.friendships, public.follows, public.saves, public.post_reactions;
delete from public.comments where post_id is not null;
alter table public.comments drop constraint if exists comments_target_check;
alter table public.comments drop column if exists post_id, drop column if exists edited_at, drop column if exists deleted_at;
alter table public.comments alter column fixture_id set not null;
drop index if exists public.comments_post_idx;
drop index if exists public.comments_fixture_idx;
delete from public.comment_reactions where emoji = 'like';
alter table public.comment_reactions drop constraint if exists comment_reactions_emoji_check;
alter table public.comment_reactions add constraint comment_reactions_emoji_check check (emoji = any (array['fire','shock','laugh','sad','clap']));
drop table if exists public.posts;
alter table public.polls drop column if exists created_by, drop column if exists group_id, drop column if exists closes_at, drop column if exists fixture_id, drop column if exists claim, drop column if exists result, drop column if exists settled_at;
drop table if exists public.group_invites, public.group_members, public.groups;
alter table public.profiles drop column if exists bio, drop column if exists avatar, drop column if exists fav_teams, drop column if exists fav_sports, drop column if exists is_private, drop column if exists tips_public, drop column if exists role, drop column if exists notify, drop column if exists verified, drop column if exists updated_at;
