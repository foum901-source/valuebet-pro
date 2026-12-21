// Prüft die V7-Social-Migration in einer isolierten Postgres-Instanz (PGlite), nie gegen die echte Datenbank.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
const rd = (f: string) => readFileSync(new URL(`../docs/${f}`, import.meta.url), "utf8").replaceAll("public.", "");
// Ausschnitt des Produktionsschemas (am 21.12.2026 gelesen), danach die freigegebene V6.2-Migration.
const BASE = `create table devices (id uuid primary key default gen_random_uuid(), name text not null, token_hash text not null, status text not null default 'wartet', is_admin boolean not null default false);
create table profiles (device_id uuid primary key, nick text not null check (char_length(nick) between 2 and 20), created_at timestamptz not null default now());
create table comments (id uuid primary key default gen_random_uuid(), fixture_id text not null, device_id uuid not null, body text not null check (char_length(body) between 1 and 300), hidden boolean not null default false, created_at timestamptz not null default now());
create table polls (id uuid primary key default gen_random_uuid(), question text not null, options text[] not null, is_open boolean not null default true, created_at timestamptz not null default now());
create table poll_votes (poll_id uuid not null, device_id uuid not null, option_idx integer not null, created_at timestamptz not null default now(), primary key (poll_id, device_id));`;
describe("V7-Social-Migration (isoliert)", () => {
  it("hin (zweimal), Regeln, Credits atomar, zurück, wieder hin", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const db = new PGlite();
    const q = async (s: string) => (await db.query(s)).rows as Record<string, any>[];
    await db.exec(BASE); await db.exec(rd("V62_DATENBANK.sql"));
    await q(`insert into polls (question, options) values ('Bestand', '{a,b}')`);
    await q(`insert into profiles (device_id, nick) values (gen_random_uuid(), 'Alt')`);
    await db.exec(rd("V7_SOCIAL_DATENBANK.sql")); await db.exec(rd("V7_SOCIAL_DATENBANK.sql"));
    // Bestehende Daten bleiben
    expect((await q(`select count(*)::int n from polls`))[0].n).toBe(1);
    expect((await q(`select role, is_private, tips_public from profiles`))[0]).toEqual({ role: "user", is_private: false, tips_public: false });
    const [a, b, c] = await q(`insert into devices (name, token_hash) values ('A','1'),('B','2'),('C','3') returning id`);
    // Beitrag, Kommentar am Beitrag, Kommentar am Spiel; beides zugleich oder keins ist verboten
    const [p] = await q(`insert into posts (author_id, body) values ('${a.id}', 'Erster Beitrag') returning id`);
    await q(`insert into comments (post_id, device_id, body) values ('${p.id}', '${b.id}', 'Antwort von B')`);
    await q(`insert into comments (fixture_id, device_id, body) values ('ger.1:1', '${b.id}', 'Zum Spiel')`);
    await expect(q(`insert into comments (fixture_id, post_id, device_id, body) values ('ger.1:1', '${p.id}', '${b.id}', 'x')`)).rejects.toThrow();
    await expect(q(`insert into comments (device_id, body) values ('${b.id}', 'x')`)).rejects.toThrow();
    await q(`insert into comment_reactions (comment_id, device_id, emoji) select id, '${c.id}', 'like' from comments where post_id is not null`);
    await q(`insert into post_reactions (post_id, device_id, emoji) values ('${p.id}', '${c.id}', 'like')`);
    await expect(q(`insert into post_reactions (post_id, device_id, emoji) values ('${p.id}', '${c.id}', 'fire')`)).rejects.toThrow();
    // Folgen sich selbst und Freundschaft falsch herum verboten
    await expect(q(`insert into follows values ('${a.id}', '${a.id}')`)).rejects.toThrow();
    const [lo, hi] = [a.id, b.id].sort();
    await q(`insert into friendships (low_id, high_id, requested_by) values ('${lo}', '${hi}', '${a.id}')`);
    await expect(q(`insert into friendships (low_id, high_id, requested_by) values ('${hi}', '${lo}', '${a.id}')`)).rejects.toThrow();
    // Gruppe, Mitglieder, Beitrag in der Gruppe
    const [g] = await q(`insert into groups (name, slug, visibility, owner_id) values ('Derby-Freunde', 'derby-freunde', 'private', '${a.id}') returning id`);
    await q(`insert into group_members (group_id, device_id, role) values ('${g.id}', '${a.id}', 'owner'), ('${g.id}', '${b.id}', 'member')`);
    await q(`insert into posts (author_id, body, group_id) values ('${b.id}', 'Gruppenbeitrag', '${g.id}')`);
    await expect(q(`insert into groups (name, slug, owner_id) values ('X', 'Ungültig!', '${a.id}')`)).rejects.toThrow();
    // Benachrichtigungen bündeln: nur eine ungelesene je Schlüssel
    await q(`insert into notifications (device_id, kind, actor_id, target_type, target_id, group_key) values ('${a.id}', 'reaction', '${c.id}', 'post', '${p.id}', 'reaction:${p.id}')`);
    await expect(q(`insert into notifications (device_id, kind, actor_id, target_type, target_id, group_key) values ('${a.id}', 'reaction', '${b.id}', 'post', '${p.id}', 'reaction:${p.id}')`)).rejects.toThrow();
    await q(`update notifications set read_at = now()`);
    await q(`insert into notifications (device_id, kind, actor_id, target_type, target_id, group_key) values ('${a.id}', 'reaction', '${b.id}', 'post', '${p.id}', 'reaction:${p.id}')`);
    // Credits: keine doppelte Gutschrift, Tageslimit, atomares Einlösen, Premium nie verkürzt
    expect((await q(`select award_credits('${a.id}', 50, 'tipp_richtig', 'ger.1:1', 'tipp:${a.id}:ger.1:1', 100) ok`))[0].ok).toBe(true);
    expect((await q(`select award_credits('${a.id}', 50, 'tipp_richtig', 'ger.1:1', 'tipp:${a.id}:ger.1:1', 100) ok`))[0].ok).toBe(false);
    expect((await q(`select award_credits('${a.id}', 50, 'tipp_richtig', 'ger.1:2', 'tipp:${a.id}:ger.1:2', 100) ok`))[0].ok).toBe(true);
    expect((await q(`select award_credits('${a.id}', 1, 'tipp_richtig', 'ger.1:3', 'tipp:${a.id}:ger.1:3', 100) ok`))[0].ok).toBe(false); // Tageslimit 100
    expect((await q(`select redeem_credits('${a.id}', 'rahmen_gold', 500, 'redeem-1', null, null) r`))[0].r).toMatchObject({ ok: false, balance: 100 });
    expect((await q(`select redeem_credits('${a.id}', 'abzeichen_start', 30, 'redeem-2', null, null) r`))[0].r).toMatchObject({ ok: true, balance: 70 });
    expect((await q(`select redeem_credits('${a.id}', 'abzeichen_start', 30, 'redeem-2', null, null) r`))[0].r).toMatchObject({ ok: true, repeat: true, balance: 70 }); // gleicher Schlüssel: nicht doppelt
    expect((await q(`select redeem_credits('${a.id}', 'abzeichen_start', 30, 'redeem-3', null, null) r`))[0].r).toMatchObject({ ok: false, text: "Schon vorhanden" });
    await q(`insert into entitlements (device_id, source, starts_at, ends_at) values ('${a.id}', 'trial', now(), now() + interval '10 days')`);
    expect((await q(`select redeem_credits('${a.id}', 'premium_tag', 60, 'redeem-4', 1, null) r`))[0].r).toMatchObject({ ok: true, balance: 10 });
    const ends = await q(`select ends_at from entitlements where device_id='${a.id}' order by ends_at`);
    expect(Date.parse(ends[1].ends_at) - Date.parse(ends[0].ends_at)).toBe(864e5); // hängt an das bestehende Ende an
    await expect(q(`insert into credit_ledger (device_id, delta, reason, idem_key) values ('${a.id}', 0, 'test', 'key0')`)).rejects.toThrow();
    // Zeilenschutz an allen neuen Tabellen
    const rls = await q(`select relname, relrowsecurity from pg_class where relkind='r' and relnamespace='public'::regnamespace and not relrowsecurity and relname not in ('devices','profiles','comments','polls','poll_votes')`);
    expect(rls).toEqual([]);
    // Zurück: Grundschema und Bestandsdaten bleiben, Spiel-Kommentare bleiben
    await db.exec(rd("V7_SOCIAL_DATENBANK_ZURUECK.sql"));
    expect((await q(`select count(*)::int n from comments`))[0].n).toBe(1);
    expect((await q(`select count(*)::int n from polls`))[0].n).toBe(1);
    expect((await q(`select count(*)::int n from information_schema.tables where table_name in ('posts','groups','credit_ledger','notifications')`))[0].n).toBe(0);
    await db.exec(rd("V7_SOCIAL_DATENBANK.sql"));
    await db.close();
  }, 120000);
});
