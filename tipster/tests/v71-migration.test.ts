// Prüft die Migration für Antworten und Reaktionen in einer isolierten Postgres-Instanz im Speicher (PGlite), nie gegen die echte Datenbank.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
const up = readFileSync(new URL("../docs/V62_DATENBANK.sql", import.meta.url), "utf8"), down = readFileSync(new URL("../docs/V62_DATENBANK_ZURUECK.sql", import.meta.url), "utf8");
// Ausschnitt des Produktionsschemas (am 21.12.2026 aus information_schema gelesen): comments ohne Fremdschlüssel auf devices.
const BASE = `create table devices (id uuid primary key default gen_random_uuid(), name text not null, token_hash text not null, status text not null default 'wartet', is_admin boolean not null default false);
create table comments (id uuid primary key default gen_random_uuid(), fixture_id text not null, device_id uuid not null, body text not null check (char_length(body) between 1 and 300), hidden boolean not null default false, created_at timestamptz not null default now());
alter table comments enable row level security;`;
describe("Migration Antworten und Reaktionen (isoliert)", () => {
  it("hin, Löschverhalten, Reaktionen, zurück, nochmal hin", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const db = new PGlite();
    await db.exec(BASE.replaceAll(" public.", " "));
    const q = async (s: string) => (await db.query(s)).rows as Record<string, unknown>[];
    await db.exec(up.replaceAll("public.", ""));
    await db.exec(up.replaceAll("public.", "")); // zweimal einspielen schadet nicht
    const [a, b] = await q(`insert into devices (name, token_hash) values ('A','x'),('B','y') returning id`);
    const [top] = await q(`insert into comments (fixture_id, device_id, body) values ('ger.1:1','${a.id}','Hauptkommentar') returning id`);
    const [rep] = await q(`insert into comments (fixture_id, device_id, body, parent_id) values ('ger.1:1','${b.id}','Antwort','${top.id}') returning id`);
    await q(`insert into comment_reactions (comment_id, device_id, emoji) values ('${rep.id}','${a.id}','fire')`);
    // Ungültiges Emoji und doppelte Reaktion werden abgelehnt
    await expect(q(`insert into comment_reactions (comment_id, device_id, emoji) values ('${rep.id}','${b.id}','x')`)).rejects.toThrow();
    await expect(q(`insert into comment_reactions (comment_id, device_id, emoji) values ('${rep.id}','${a.id}','sad')`)).rejects.toThrow();
    // Hauptkommentar mit Antworten lässt sich nicht hart löschen: Antworten anderer verschwinden nie stillschweigend
    await expect(q(`delete from comments where id='${top.id}'`)).rejects.toThrow();
    expect((await q(`select count(*)::int n from comments`))[0].n).toBe(2);
    // Antwort löschen nimmt ihre Reaktionen mit, danach geht auch der Hauptkommentar
    await q(`delete from comments where id='${rep.id}'`);
    expect((await q(`select count(*)::int n from comment_reactions`))[0].n).toBe(0);
    await q(`delete from comments where id='${top.id}'`);
    // Gerät löschen entfernt seine Reaktionen
    const [c2] = await q(`insert into comments (fixture_id, device_id, body) values ('ger.1:2','${a.id}','Neu') returning id`);
    await q(`insert into comment_reactions (comment_id, device_id, emoji) values ('${c2.id}','${b.id}','clap')`);
    await q(`delete from devices where id='${b.id}'`);
    expect((await q(`select count(*)::int n from comment_reactions`))[0].n).toBe(0);
    // Zeilenschutz an
    expect((await q(`select relrowsecurity r from pg_class where relname='comment_reactions'`))[0].r).toBe(true);
    // Zurück: Kommentare bleiben, Spalte und Tabelle weg; danach wieder einspielbar
    await db.exec(down.replaceAll("public.", ""));
    expect((await q(`select count(*)::int n from comments`))[0].n).toBe(1);
    expect((await q(`select count(*)::int n from information_schema.columns where table_name='comments' and column_name='parent_id'`))[0].n).toBe(0);
    expect((await q(`select count(*)::int n from information_schema.tables where table_name='comment_reactions'`))[0].n).toBe(0);
    await db.exec(up.replaceAll("public.", ""));
    expect((await q(`select count(*)::int n from information_schema.columns where table_name='comments' and column_name='parent_id'`))[0].n).toBe(1);
    await db.close();
  }, 60000);
});
