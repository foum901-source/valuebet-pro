-- Abbild des Produktionsschemas (public, nur Struktur, keine Daten), am 21.12.2026 aus pg_catalog gelesen. NUR für lokale Tests (tools/pgrest.mjs).
-- Fremdschlüssel fehlen bewusst; die App prüft Beziehungen selbst, die Migrationstests prüfen die Fremdschlüssel getrennt.
create table if not exists activity_days (
  "device_id" uuid not null,
  "day" date not null,
  PRIMARY KEY (device_id, day)
);
CREATE INDEX IF NOT EXISTS activity_days_day_idx ON activity_days USING btree (day);
create table if not exists ai_usage (
  "id" bigint generated always as identity not null,
  "day" date default CURRENT_DATE not null,
  "feature" text not null,
  "model" text not null,
  "input_tokens" integer default 0 not null,
  "output_tokens" integer default 0 not null,
  "cost_micro_eur" bigint default 0 not null,
  "created_at" timestamp with time zone default now() not null,
  CHECK ((cost_micro_eur >= 0)),
  CHECK (((char_length(feature) >= 2) AND (char_length(feature) <= 40))),
  CHECK ((input_tokens >= 0)),
  CHECK (((char_length(model) >= 2) AND (char_length(model) <= 80))),
  CHECK ((output_tokens >= 0)),
  PRIMARY KEY (id)
);
CREATE INDEX IF NOT EXISTS ai_usage_day_idx ON ai_usage USING btree (day);
create table if not exists blocks (
  "blocker_id" uuid not null,
  "blocked_id" uuid not null,
  "kind" text default 'block'::text not null,
  "created_at" timestamp with time zone default now() not null,
  CHECK ((blocker_id <> blocked_id)),
  CHECK ((kind = ANY (ARRAY['block'::text, 'mute'::text]))),
  PRIMARY KEY (blocker_id, blocked_id, kind)
);
CREATE INDEX IF NOT EXISTS blocks_blocked_idx ON blocks USING btree (blocked_id);
create table if not exists chat_log (
  "id" uuid default gen_random_uuid() not null,
  "created_at" timestamp with time zone default now() not null,
  "message" text not null,
  PRIMARY KEY (id)
);
CREATE INDEX IF NOT EXISTS chat_log_created_idx ON chat_log USING btree (created_at);
create table if not exists comment_reactions (
  "comment_id" uuid not null,
  "device_id" uuid not null,
  "emoji" text not null,
  "created_at" timestamp with time zone default now() not null,
  CHECK ((emoji = ANY (ARRAY['like'::text, 'fire'::text, 'shock'::text, 'laugh'::text, 'sad'::text, 'clap'::text]))),
  PRIMARY KEY (comment_id, device_id)
);
CREATE INDEX IF NOT EXISTS comment_reactions_device_idx ON comment_reactions USING btree (device_id);
create table if not exists comment_reports (
  "comment_id" uuid not null,
  "reporter_id" uuid not null,
  "created_at" timestamp with time zone default now() not null,
  PRIMARY KEY (comment_id, reporter_id)
);
create table if not exists comments (
  "id" uuid default gen_random_uuid() not null,
  "fixture_id" text,
  "device_id" uuid not null,
  "body" text not null,
  "hidden" boolean default false not null,
  "created_at" timestamp with time zone default now() not null,
  "parent_id" uuid,
  "post_id" uuid,
  "edited_at" timestamp with time zone,
  "deleted_at" timestamp with time zone,
  CHECK (((char_length(body) >= 1) AND (char_length(body) <= 300))),
  CHECK (((fixture_id IS NOT NULL) <> (post_id IS NOT NULL))),
  PRIMARY KEY (id)
);
CREATE INDEX IF NOT EXISTS comments_parent_idx ON comments USING btree (parent_id);
CREATE INDEX IF NOT EXISTS comments_post_idx ON comments USING btree (post_id, created_at);
CREATE INDEX IF NOT EXISTS comments_fixture_idx ON comments USING btree (fixture_id, created_at);
CREATE INDEX IF NOT EXISTS comments_fixture ON comments USING btree (fixture_id, created_at);
create table if not exists creator_applications (
  "id" uuid default gen_random_uuid() not null,
  "device_id" uuid not null,
  "name" text not null,
  "sport" text not null,
  "channel" text,
  "sample" text not null,
  "wish" text,
  "contact" text not null,
  "status" text default 'pending'::text not null,
  "note" text,
  "decided_by" uuid,
  "decided_at" timestamp with time zone,
  "created_at" timestamp with time zone default now() not null,
  CHECK (((channel IS NULL) OR (char_length(channel) <= 200))),
  CHECK (((char_length(contact) >= 3) AND (char_length(contact) <= 120))),
  CHECK (((char_length(name) >= 2) AND (char_length(name) <= 60))),
  CHECK (((note IS NULL) OR (char_length(note) <= 300))),
  CHECK (((wish IS NULL) OR (char_length(wish) <= 500))),
  CHECK (((char_length(sample) >= 20) AND (char_length(sample) <= 2000))),
  CHECK (((char_length(sport) >= 2) AND (char_length(sport) <= 60))),
  CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text]))),
  PRIMARY KEY (id)
);
CREATE UNIQUE INDEX IF NOT EXISTS creator_applications_pending_key ON creator_applications USING btree (device_id) WHERE (status = 'pending'::text);
create table if not exists credit_ledger (
  "id" bigint generated always as identity not null,
  "device_id" uuid not null,
  "delta" integer not null,
  "reason" text not null,
  "ref" text,
  "idem_key" text not null,
  "created_at" timestamp with time zone default now() not null,
  CHECK (((delta <> 0) AND ((delta >= '-100000'::integer) AND (delta <= 100000)))),
  CHECK (((char_length(idem_key) >= 3) AND (char_length(idem_key) <= 160))),
  CHECK (((char_length(reason) >= 2) AND (char_length(reason) <= 40))),
  CHECK (((ref IS NULL) OR (char_length(ref) <= 120))),
  PRIMARY KEY (id),
  UNIQUE (idem_key)
);
CREATE INDEX IF NOT EXISTS credit_ledger_device_idx ON credit_ledger USING btree (device_id, created_at DESC);
create table if not exists devices (
  "id" uuid default gen_random_uuid() not null,
  "created_at" timestamp with time zone default now() not null,
  "name" text not null,
  "token_hash" text not null,
  "status" text default 'wartet'::text not null,
  "is_admin" boolean default false not null,
  "user_agent" text,
  "decided_at" timestamp with time zone,
  "valid_until" timestamp with time zone,
  CHECK (((char_length(name) >= 1) AND (char_length(name) <= 40))),
  CHECK ((status = ANY (ARRAY['wartet'::text, 'freigegeben'::text, 'abgelehnt'::text, 'gesperrt'::text]))),
  PRIMARY KEY (id),
  UNIQUE (token_hash)
);
CREATE INDEX IF NOT EXISTS devices_status_idx ON devices USING btree (status);
create table if not exists entitlements (
  "id" bigint generated always as identity not null,
  "device_id" uuid not null,
  "kind" text default 'premium'::text not null,
  "source" text not null,
  "ref" text,
  "starts_at" timestamp with time zone not null,
  "ends_at" timestamp with time zone not null,
  "created_at" timestamp with time zone default now() not null,
  CHECK ((ends_at > starts_at)),
  CHECK ((kind = ANY (ARRAY['premium'::text, 'analysis'::text]))),
  CHECK ((source = ANY (ARRAY['credits'::text, 'trial'::text, 'paid'::text, 'admin'::text]))),
  PRIMARY KEY (id)
);
CREATE INDEX IF NOT EXISTS entitlements_device_idx ON entitlements USING btree (device_id, ends_at DESC);
create table if not exists follows (
  "follower_id" uuid not null,
  "followee_id" uuid not null,
  "created_at" timestamp with time zone default now() not null,
  CHECK ((follower_id <> followee_id)),
  PRIMARY KEY (follower_id, followee_id)
);
CREATE INDEX IF NOT EXISTS follows_followee_idx ON follows USING btree (followee_id);
create table if not exists friendships (
  "low_id" uuid not null,
  "high_id" uuid not null,
  "requested_by" uuid not null,
  "status" text default 'pending'::text not null,
  "created_at" timestamp with time zone default now() not null,
  "accepted_at" timestamp with time zone,
  CHECK ((low_id < high_id)),
  CHECK (((requested_by = low_id) OR (requested_by = high_id))),
  CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text]))),
  PRIMARY KEY (low_id, high_id)
);
CREATE INDEX IF NOT EXISTS friendships_high_idx ON friendships USING btree (high_id);
create table if not exists group_invites (
  "code" text not null,
  "group_id" uuid not null,
  "created_by" uuid not null,
  "expires_at" timestamp with time zone not null,
  "max_uses" integer default 20 not null,
  "uses" integer default 0 not null,
  CHECK ((code ~ '^[A-Za-z0-9_-]{12,40}$'::text)),
  CHECK (((max_uses >= 1) AND (max_uses <= 500))),
  CHECK ((uses >= 0)),
  PRIMARY KEY (code)
);
create table if not exists group_members (
  "group_id" uuid not null,
  "device_id" uuid not null,
  "role" text default 'member'::text not null,
  "status" text default 'active'::text not null,
  "created_at" timestamp with time zone default now() not null,
  CHECK ((role = ANY (ARRAY['owner'::text, 'admin'::text, 'mod'::text, 'member'::text]))),
  CHECK ((status = ANY (ARRAY['active'::text, 'requested'::text, 'invited'::text]))),
  PRIMARY KEY (group_id, device_id)
);
CREATE INDEX IF NOT EXISTS group_members_device_idx ON group_members USING btree (device_id);
create table if not exists groups (
  "id" uuid default gen_random_uuid() not null,
  "name" text not null,
  "slug" text not null,
  "description" text,
  "rules" text,
  "sport" text,
  "visibility" text default 'public'::text not null,
  "owner_id" uuid not null,
  "avatar" text,
  "cover" text,
  "created_at" timestamp with time zone default now() not null,
  "deleted_at" timestamp with time zone,
  CHECK (((rules IS NULL) OR (char_length(rules) <= 1000))),
  CHECK (((char_length(name) >= 3) AND (char_length(name) <= 50))),
  CHECK ((slug ~ '^[a-z0-9-]{3,40}$'::text)),
  CHECK ((visibility = ANY (ARRAY['public'::text, 'private'::text, 'closed'::text]))),
  CHECK (((description IS NULL) OR (char_length(description) <= 500))),
  PRIMARY KEY (id),
  UNIQUE (slug)
);
create table if not exists moderation_logs (
  "id" bigint generated always as identity not null,
  "actor_id" uuid,
  "action" text not null,
  "target_type" text not null,
  "target_id" text not null,
  "reason" text,
  "created_at" timestamp with time zone default now() not null,
  CHECK (((char_length(action) >= 2) AND (char_length(action) <= 40))),
  CHECK (((reason IS NULL) OR (char_length(reason) <= 300))),
  PRIMARY KEY (id)
);
CREATE INDEX IF NOT EXISTS moderation_logs_created_idx ON moderation_logs USING btree (created_at DESC);
create table if not exists notifications (
  "id" bigint generated always as identity not null,
  "device_id" uuid not null,
  "kind" text not null,
  "actor_id" uuid,
  "target_type" text not null,
  "target_id" text not null,
  "group_key" text not null,
  "count" integer default 1 not null,
  "read_at" timestamp with time zone,
  "created_at" timestamp with time zone default now() not null,
  "updated_at" timestamp with time zone default now() not null,
  CHECK ((count >= 1)),
  CHECK ((kind = ANY (ARRAY['reply'::text, 'reaction'::text, 'mention'::text, 'follow'::text, 'friend_request'::text, 'friend_accept'::text, 'group_invite'::text, 'group_request'::text, 'group_post'::text, 'duel_result'::text, 'tip_result'::text, 'creator_post'::text, 'moderation'::text]))),
  CHECK ((target_type = ANY (ARRAY['post'::text, 'comment'::text, 'profile'::text, 'group'::text, 'poll'::text, 'fixture'::text, 'application'::text]))),
  PRIMARY KEY (id)
);
CREATE INDEX IF NOT EXISTS notifications_device_idx ON notifications USING btree (device_id, updated_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS notifications_unread_key ON notifications USING btree (device_id, group_key) WHERE (read_at IS NULL);
create table if not exists penalties (
  "device_id" uuid not null,
  "strikes" integer default 0 not null,
  "until" timestamp with time zone,
  "updated_at" timestamp with time zone default now() not null,
  PRIMARY KEY (device_id)
);
create table if not exists poll_votes (
  "poll_id" uuid not null,
  "device_id" uuid not null,
  "option_idx" integer not null,
  "created_at" timestamp with time zone default now() not null,
  CHECK (((option_idx >= 0) AND (option_idx <= 3))),
  PRIMARY KEY (poll_id, device_id)
);
create table if not exists polls (
  "id" uuid default gen_random_uuid() not null,
  "question" text not null,
  "options" text[] not null,
  "is_open" boolean default true not null,
  "created_at" timestamp with time zone default now() not null,
  "created_by" uuid,
  "group_id" uuid,
  "closes_at" timestamp with time zone,
  "fixture_id" text,
  "claim" text,
  "result" text,
  "settled_at" timestamp with time zone,
  CHECK (((claim IS NULL) OR (claim = ANY (ARRAY['H'::text, 'D'::text, 'A'::text])))),
  CHECK (((array_length(options, 1) >= 2) AND (array_length(options, 1) <= 4))),
  CHECK (((char_length(question) >= 3) AND (char_length(question) <= 140))),
  CHECK (((result IS NULL) OR (result = ANY (ARRAY['H'::text, 'D'::text, 'A'::text, 'void'::text])))),
  PRIMARY KEY (id)
);
create table if not exists post_reactions (
  "post_id" uuid not null,
  "device_id" uuid not null,
  "emoji" text not null,
  "created_at" timestamp with time zone default now() not null,
  CHECK ((emoji = ANY (ARRAY['like'::text, 'fire'::text, 'shock'::text, 'laugh'::text, 'sad'::text, 'clap'::text]))),
  PRIMARY KEY (post_id, device_id)
);
CREATE INDEX IF NOT EXISTS post_reactions_device_idx ON post_reactions USING btree (device_id);
create table if not exists posts (
  "id" uuid default gen_random_uuid() not null,
  "author_id" uuid,
  "is_app" boolean default false not null,
  "kind" text default 'text'::text not null,
  "body" text not null,
  "group_id" uuid,
  "poll_id" uuid,
  "ref_fixture" text,
  "ref_team" text,
  "ref_league" text,
  "pinned" boolean default false not null,
  "hidden" boolean default false not null,
  "edited_at" timestamp with time zone,
  "deleted_at" timestamp with time zone,
  "created_at" timestamp with time zone default now() not null,
  CHECK (((char_length(body) >= 1) AND (char_length(body) <= 2000))),
  CHECK ((is_app OR (author_id IS NOT NULL) OR (deleted_at IS NOT NULL))),
  CHECK ((kind = ANY (ARRAY['text'::text, 'prognose'::text, 'analyse'::text, 'umfrage'::text, 'hot_take'::text, 'bewertung'::text, 'spielerbewertung'::text, 'vergleich'::text, 'reaktion'::text, 'frage'::text]))),
  PRIMARY KEY (id)
);
CREATE INDEX IF NOT EXISTS posts_fixture_idx ON posts USING btree (ref_fixture);
CREATE INDEX IF NOT EXISTS posts_created_idx ON posts USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS posts_author_idx ON posts USING btree (author_id, created_at DESC);
CREATE INDEX IF NOT EXISTS posts_group_idx ON posts USING btree (group_id, created_at DESC);
create table if not exists predictions (
  "id" uuid default gen_random_uuid() not null,
  "created_at" timestamp with time zone default now() not null,
  "fixture_id" text not null,
  "league" text not null,
  "home" text not null,
  "away" text not null,
  "kickoff" timestamp with time zone not null,
  "market" text not null,
  "selection" text not null,
  "odds" numeric(8,3) not null,
  "model_prob" numeric(6,5) not null,
  "ev" numeric(7,4),
  "stake_pct" numeric(6,3),
  "ai_comment" text,
  "status" text default 'offen'::text not null,
  "result_home" integer,
  "result_away" integer,
  "settled_at" timestamp with time zone,
  "source" text default 'stake'::text not null,
  CHECK (((model_prob > (0)::numeric) AND (model_prob < (1)::numeric))),
  CHECK ((odds > (1)::numeric)),
  CHECK ((source = ANY (ARRAY['stake'::text, 'modell'::text]))),
  CHECK ((status = ANY (ARRAY['offen'::text, 'gewonnen'::text, 'verloren'::text, 'void'::text]))),
  PRIMARY KEY (id),
  UNIQUE (fixture_id, market, selection)
);
CREATE INDEX IF NOT EXISTS predictions_status_idx ON predictions USING btree (status, kickoff);
create table if not exists profiles (
  "device_id" uuid not null,
  "nick" text not null,
  "created_at" timestamp with time zone default now() not null,
  "bio" text,
  "avatar" text,
  "fav_teams" text[] default '{}'::text[] not null,
  "fav_sports" text[] default '{}'::text[] not null,
  "is_private" boolean default false not null,
  "tips_public" boolean default false not null,
  "role" text default 'user'::text not null,
  "notify" jsonb default '{}'::jsonb not null,
  "verified" boolean default false not null,
  "updated_at" timestamp with time zone default now() not null,
  CHECK ((cardinality(fav_teams) <= 10)),
  CHECK (((bio IS NULL) OR (char_length(bio) <= 280))),
  CHECK ((cardinality(fav_sports) <= 7)),
  CHECK (((avatar IS NULL) OR (avatar ~ '^(c[0-9]):[^\s]{1,8}$'::text))),
  CHECK (((char_length(nick) >= 2) AND (char_length(nick) <= 20))),
  CHECK ((role = ANY (ARRAY['user'::text, 'creator'::text, 'mod'::text]))),
  PRIMARY KEY (device_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS profiles_nick_lower ON profiles USING btree (lower(nick));
create table if not exists reactions (
  "fixture_id" text not null,
  "device_id" uuid not null,
  "emoji" text not null,
  "created_at" timestamp with time zone default now() not null,
  CHECK ((emoji = ANY (ARRAY['fire'::text, 'shock'::text, 'laugh'::text, 'sad'::text, 'clap'::text]))),
  PRIMARY KEY (fixture_id, device_id)
);
create table if not exists redemptions (
  "id" bigint generated always as identity not null,
  "device_id" uuid not null,
  "reward_id" text not null,
  "cost" integer not null,
  "created_at" timestamp with time zone default now() not null,
  CHECK ((cost > 0)),
  CHECK ((reward_id = ANY (ARRAY['boost24'::text, 'rahmen'::text, 'monat'::text]))),
  PRIMARY KEY (id)
);
CREATE INDEX IF NOT EXISTS redemptions_device ON redemptions USING btree (device_id);
create table if not exists reminders (
  "device_id" uuid not null,
  "fixture_id" text not null,
  "minutes" integer not null,
  "kickoff" timestamp with time zone not null,
  "home" text,
  "away" text,
  "sent_at" timestamp with time zone,
  "result_sent_at" timestamp with time zone,
  "created_at" timestamp with time zone default now() not null,
  CHECK (((minutes >= 1) AND (minutes <= 180))),
  PRIMARY KEY (device_id, fixture_id)
);
CREATE INDEX IF NOT EXISTS reminders_open ON reminders USING btree (kickoff) WHERE ((sent_at IS NULL) OR (result_sent_at IS NULL));
create table if not exists reports (
  "id" bigint generated always as identity not null,
  "target_type" text not null,
  "target_id" text not null,
  "reporter_id" uuid not null,
  "reason" text,
  "status" text default 'open'::text not null,
  "decided_by" uuid,
  "decided_at" timestamp with time zone,
  "created_at" timestamp with time zone default now() not null,
  CHECK (((reason IS NULL) OR (char_length(reason) <= 300))),
  CHECK ((status = ANY (ARRAY['open'::text, 'done'::text, 'rejected'::text]))),
  CHECK ((target_type = ANY (ARRAY['comment'::text, 'post'::text, 'profile'::text, 'group'::text]))),
  PRIMARY KEY (id),
  UNIQUE (target_type, target_id, reporter_id)
);
CREATE INDEX IF NOT EXISTS reports_open_idx ON reports USING btree (status, created_at);
create table if not exists saves (
  "device_id" uuid not null,
  "post_id" uuid not null,
  "created_at" timestamp with time zone default now() not null,
  PRIMARY KEY (device_id, post_id)
);
create table if not exists tg_link_codes (
  "code" text not null,
  "device_id" uuid not null,
  "expires_at" timestamp with time zone not null,
  CHECK ((code ~ '^[A-Z0-9]{6}$'::text)),
  PRIMARY KEY (code)
);
create table if not exists tg_links (
  "device_id" uuid not null,
  "chat_id" bigint not null,
  "linked_at" timestamp with time zone default now() not null,
  PRIMARY KEY (device_id),
  UNIQUE (chat_id)
);
create table if not exists tg_state (
  "id" integer default 1 not null,
  "chat_id" bigint,
  "update_offset" bigint default 0 not null,
  "last_sent" date,
  CHECK ((id = 1)),
  PRIMARY KEY (id)
);
create table if not exists tip_likes (
  "author_id" uuid not null,
  "fixture_id" text not null,
  "voter_id" uuid not null,
  "created_at" timestamp with time zone default now() not null,
  PRIMARY KEY (author_id, fixture_id, voter_id)
);
create table if not exists tips (
  "device_id" uuid not null,
  "fixture_id" text not null,
  "pick" text not null,
  "prob" numeric not null,
  "reason" text,
  "kickoff" timestamp with time zone not null,
  "home" text,
  "away" text,
  "league" text,
  "copied_from" uuid,
  "created_at" timestamp with time zone default now() not null,
  CHECK ((pick = ANY (ARRAY['H'::text, 'D'::text, 'A'::text]))),
  CHECK (((prob > (0)::numeric) AND (prob <= (1)::numeric))),
  CHECK (((reason IS NULL) OR (char_length(reason) <= 140))),
  PRIMARY KEY (device_id, fixture_id)
);
CREATE INDEX IF NOT EXISTS tips_fixture ON tips USING btree (fixture_id);
create table if not exists user_items (
  "device_id" uuid not null,
  "item_id" text not null,
  "acquired_at" timestamp with time zone default now() not null,
  "expires_at" timestamp with time zone,
  "equipped" boolean default false not null,
  CHECK ((item_id ~ '^[a-z0-9_-]{2,40}$'::text)),
  PRIMARY KEY (device_id, item_id)
);
create table if not exists votes (
  "device_id" uuid not null,
  "fixture_id" text not null,
  "pick" text not null,
  "is_host" boolean default false not null,
  "created_at" timestamp with time zone default now() not null,
  CHECK ((pick = ANY (ARRAY['H'::text, 'D'::text, 'A'::text]))),
  PRIMARY KEY (device_id, fixture_id)
);
CREATE INDEX IF NOT EXISTS votes_fixture_idx ON votes USING btree (fixture_id);
create or replace view calibration as SELECT market, league,
    count(*) FILTER (WHERE (status = ANY (ARRAY['gewonnen'::text, 'verloren'::text]))) AS n,
    avg(model_prob) FILTER (WHERE (status = ANY (ARRAY['gewonnen'::text, 'verloren'::text]))) AS erwartet,
    avg(((status = 'gewonnen'::text))::integer) FILTER (WHERE (status = ANY (ARRAY['gewonnen'::text, 'verloren'::text]))) AS tatsaechlich,
    COALESCE(sum(CASE WHEN (status = 'gewonnen'::text) THEN (odds - (1)::numeric) WHEN (status = 'verloren'::text) THEN ('-1'::integer)::numeric ELSE (0)::numeric END) FILTER (WHERE (source = 'stake'::text)), (0)::numeric) AS einheiten_gewinn
   FROM predictions GROUP BY market, league;
