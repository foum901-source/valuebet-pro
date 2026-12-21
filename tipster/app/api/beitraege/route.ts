import { after } from "next/server";
// Beiträge: Feed lesen (Reiter, Gruppe, Profil, Spiel, gespeichert, einzeln), erstellen, bearbeiten, löschen, reagieren, speichern, melden, anpinnen.
import { rest } from "@/lib/db";
import { me, needProfile, json, fail, notify, mentionsIn, idsForNicks, canModerate, logMod, hiddenFor, UUID, NICK, underReview } from "@/lib/social/core";
import { cleanText, guardWrite, POST_LIMIT } from "@/lib/social/guard";
import { decorate, loadFeed, POST_COLS, TABS, type PostRow, type Tab } from "@/lib/social/feed";
import { canSeePost, canSeeGroup, membership, canManage, canModGroup, areFriends, GROUP_COLS, type GroupRow } from "@/lib/social/posts";
import { isFixtureId } from "@/lib/votes";
import { findMatchForAction, SourceDown } from "@/lib/data";
import { award } from "@/lib/economy";
import { readMine } from "@/lib/mine";
import { inMine } from "@/lib/prefs";
import { SPORTS } from "@/lib/sport";
export const dynamic = "force-dynamic";
const KINDS = ["text", "prognose", "analyse", "umfrage", "hot_take", "bewertung", "spielerbewertung", "vergleich", "reaktion"] as const;
const EMOJI = ["like", "fire", "shock", "laugh", "sad", "clap"];
const one = async (id: string) => (await rest<PostRow[]>(`posts?id=eq.${id}&select=${POST_COLS}&limit=1`))[0] ?? null;

export async function GET(req: Request) {
  const m = await me().catch(() => undefined);
  if (m === undefined) return json({ aktiv: false });
  if (!m) return fail("Kein Zugang.", 401);
  const sp = new URL(req.url).searchParams, id = m.d.id;
  try {
    const single = sp.get("id");
    if (single) {
      if (!UUID.test(single)) return fail("Ungültig.", 400);
      const p = await one(single);
      if (!p || p.hidden || p.deleted_at || !(await canSeePost(p, id)) || (p.author_id && (await hiddenFor(id)).has(p.author_id))) return fail("Diesen Beitrag gibt es nicht oder du darfst ihn nicht sehen.", 404);
      return json({ aktiv: true, posts: await decorate([p], id), nick: m.p?.nick ?? null });
    }
    const group = sp.get("gruppe"), nick = sp.get("profil"), fixture = sp.get("spiel");
    let rows: PostRow[] | null = null;
    if (group) {
      const g = (await rest<GroupRow[]>(`groups?slug=eq.${encodeURIComponent(group)}&select=${GROUP_COLS}&limit=1`))[0];
      if (!g || !(await canSeeGroup(g, id))) return fail("Diese Gruppe gibt es nicht oder sie ist privat.", 404);
      rows = await rest<PostRow[]>(`posts?group_id=eq.${g.id}&hidden=eq.false&deleted_at=is.null&select=${POST_COLS}&order=pinned.desc,created_at.desc&limit=60`);
    } else if (nick) {
      if (!NICK.test(nick)) return fail("Ungültig.", 400);
      const prof = (await rest<{ device_id: string; is_private: boolean }[]>(`profiles?nick=eq.${encodeURIComponent(nick)}&select=device_id,is_private&limit=1`))[0];
      if (!prof) return fail("Dieses Profil gibt es nicht.", 404);
      if (prof.is_private && prof.device_id !== id && !(await areFriends(prof.device_id, id))) return json({ aktiv: true, privat: true, posts: [] });
      rows = await rest<PostRow[]>(`posts?author_id=eq.${prof.device_id}&group_id=is.null&hidden=eq.false&deleted_at=is.null&select=${POST_COLS}&order=created_at.desc&limit=60`);
    } else if (fixture) {
      if (!isFixtureId(fixture)) return fail("Ungültig.", 400);
      rows = await rest<PostRow[]>(`posts?ref_fixture=eq.${encodeURIComponent(fixture)}&group_id=is.null&hidden=eq.false&deleted_at=is.null&select=${POST_COLS}&order=created_at.desc&limit=30`);
    } else if (sp.get("gespeichert") === "1") {
      const s = await rest<{ post_id: string }[]>(`saves?device_id=eq.${id}&select=post_id&order=created_at.desc&limit=100`);
      rows = s.length ? await rest<PostRow[]>(`posts?id=in.(${s.map((x) => x.post_id).join(",")})&hidden=eq.false&deleted_at=is.null&select=${POST_COLS}&limit=100`) : [];
      const ok: PostRow[] = []; for (const p of rows) if (await canSeePost(p, id)) ok.push(p); rows = ok;
    }
    if (rows) {
      const hidden = await hiddenFor(id), vis: PostRow[] = [];
      for (const p of rows) if ((!p.author_id || !hidden.has(p.author_id)) && (!!group || !!nick || (await canSeePost(p, id)))) vis.push(p);
      return json({ aktiv: true, posts: await decorate(vis, id), nick: m.p?.nick ?? null });
    }
    const tab = (TABS as string[]).includes(sp.get("tab") ?? "") ? (sp.get("tab") as Tab) : "fuerdich";
    const { mine } = await readMine(), mineSports = new Set(SPORTS.map((s) => s.key).filter((k) => inMine(k, mine)));
    return json({ aktiv: true, tab, posts: await loadFeed(id, tab, { before: sp.get("vor") ?? undefined, mineSports }), nick: m.p?.nick ?? null });
  } catch { return json({ aktiv: false }); }
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const r = await needProfile(); if (r instanceof Response) return r;
  const id = r.d.id;
  try {
    if (b.a) {
      if (typeof b.id !== "string" || !UUID.test(b.id)) return fail("Ungültig.", 400);
      const p = await one(b.id);
      if (!p || p.deleted_at || (p.hidden && b.a !== "hide") || !(await canSeePost(p, id))) return fail("Diesen Beitrag gibt es nicht mehr.", 404);
      if (b.a === "react") {
        if (b.emoji !== null && !EMOJI.includes(b.emoji)) return fail("Ungültig.", 400);
        if (p.author_id && (await hiddenFor(id)).has(p.author_id)) return fail("Du hast diese Person blockiert oder sie dich.", 403);
        if (b.emoji === null) { await rest(`post_reactions?post_id=eq.${b.id}&device_id=eq.${id}`, { method: "DELETE", prefer: "return=minimal" }); return json({ ok: true }); }
        const before = (await rest<unknown[]>(`post_reactions?post_id=eq.${b.id}&device_id=eq.${id}&select=emoji&limit=1`)).length > 0;
        await rest("post_reactions?on_conflict=post_id,device_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ post_id: b.id, device_id: id, emoji: b.emoji }) });
        if (!before && p.author_id) {
          await notify(p.author_id, "reaction", id, "post", p.id, `reaction:post:${p.id}`);
          // Hilfreich: drei verschiedene Personen außer dem Autor haben reagiert (einmal je Beitrag)
          const n = (await rest<{ device_id: string }[]>(`post_reactions?post_id=eq.${b.id}&select=device_id&limit=10`)).filter((x) => x.device_id !== p.author_id).length;
          if (n >= 3) void award(p.author_id, "hilfreich", `beitrag:${p.id}`, p.id);
        }
        return json({ ok: true });
      }
      if (b.a === "save") {
        const on = b.on !== false;
        if (on) await rest("saves?on_conflict=device_id,post_id", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: JSON.stringify({ device_id: id, post_id: b.id }) });
        else await rest(`saves?device_id=eq.${id}&post_id=eq.${b.id}`, { method: "DELETE", prefer: "return=minimal" });
        return json({ ok: true, saved: on });
      }
      if (b.a === "report") {
        if (p.author_id === id) return fail("Eigene Beiträge kannst du löschen statt melden.", 400);
        await rest("reports?on_conflict=target_type,target_id,reporter_id", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: JSON.stringify({ target_type: "post", target_id: b.id, reporter_id: id, reason: cleanText(b.reason, 300) || null }) });
        const n = await rest<unknown[]>(`reports?target_type=eq.post&target_id=eq.${b.id}&status=eq.open&select=id&limit=10`);
        if (n.length >= 3) await rest(`posts?id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ hidden: true }) });
        return json({ ok: true, ausgeblendet: n.length >= 3 });
      }
      if (b.a === "pin" || b.a === "hide") {
        const mem = p.group_id ? await membership(p.group_id, id) : null;
        const allowed = b.a === "pin" ? !!p.group_id && canManage(mem) : canModerate(r.role) || (!!p.group_id && canModGroup(mem));
        if (!allowed) return fail("Dafür fehlen dir die Rechte.", 403);
        await rest(`posts?id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify(b.a === "pin" ? { pinned: b.on !== false } : { hidden: b.on !== false }) });
        await logMod(id, b.a === "pin" ? (b.on !== false ? "beitrag_anpinnen" : "beitrag_lospinnen") : (b.on !== false ? "beitrag_ausblenden" : "beitrag_einblenden"), "post", b.id, cleanText(b.reason, 300) || null);
        return json({ ok: true });
      }
      return fail("Unbekannte Aktion.", 400);
    }
    // Neuer Beitrag
    const kind = (KINDS as readonly string[]).includes(b.kind) ? b.kind : "text";
    const body = cleanText(b.body, 2000); if (!body) return fail("Schreibe zuerst etwas.", 400);
    const g = await guardWrite(id, body, POST_LIMIT); if (g) return g;
    let group: GroupRow | null = null;
    if (b.gruppe) {
      group = (await rest<GroupRow[]>(`groups?slug=eq.${encodeURIComponent(String(b.gruppe))}&select=${GROUP_COLS}&limit=1`))[0] ?? null;
      if (!group || group.deleted_at) return fail("Diese Gruppe gibt es nicht.", 404);
      if ((await membership(group.id, id))?.status !== "active") return fail("Nur Mitglieder können hier schreiben.", 403);
    }
    const fixture = isFixtureId(b.spiel) ? b.spiel : null;
    const league = typeof b.liga === "string" && /^[a-z0-9._-]{2,30}$/.test(b.liga) ? b.liga : fixture ? fixture.split(":")[0] : null;
    const team = cleanText(b.team, 60) || null;
    let pollId: string | null = null;
    if (kind === "umfrage" || kind === "hot_take") {
      let options: string[], closes: string, claim: string | null = null, fx: string | null = null;
      if (kind === "umfrage") {
        options = (Array.isArray(b.optionen) ? b.optionen : []).map((o: unknown) => cleanText(o, 60)).filter(Boolean);
        if (options.length < 2 || options.length > 4 || new Set(options.map((o) => o.toLowerCase())).size !== options.length) return fail("Eine Umfrage braucht zwei bis vier verschiedene Antworten.", 400);
        const days = Math.min(30, Math.max(1, Number(b.tage) || 3));
        closes = new Date(Date.now() + days * 864e5).toISOString();
      } else {
        options = ["Stimme zu", "Widerspreche"];
        if (fixture && ["H", "D", "A"].includes(b.these)) {
          // Messbare These: Spiel und Ausgang stehen fest, geschlossen wird mit Anpfiff (Zeit aus der Quelle, nie vom Gerät).
          const mt = await findMatchForAction(fixture, b.d).catch((e) => { if (e instanceof SourceDown) return "down" as const; throw e; });
          if (mt === "down") return fail("Die Spieldaten sind gerade nicht erreichbar. Bitte gleich noch einmal versuchen.", 503);
          if (!mt || mt.state !== "pre" || Date.parse(mt.kickoff) <= Date.now()) return fail("Fan-Duelle gehen nur für Spiele, die noch nicht begonnen haben.", 409);
          if (b.these === "D" && mt.slug && ["nhl", "nba", "ger.del"].includes(mt.slug)) return fail("Ein Unentschieden gibt es in dieser Sportart nicht als Endstand.", 400);
          claim = b.these; fx = fixture; closes = mt.kickoff;
        } else closes = new Date(Date.now() + 7 * 864e5).toISOString(); // reine Meinung: wird nie als richtig oder falsch bewertet
      }
      const poll = (await rest<{ id: string }[]>("polls", { method: "POST", prefer: "return=representation", body: JSON.stringify({ question: body.slice(0, 200), options, is_open: true, created_by: id, group_id: group?.id ?? null, closes_at: closes, fixture_id: fx, claim }) }))?.[0];
      pollId = poll?.id ?? null;
      if (!pollId) return fail("Die Umfrage konnte nicht angelegt werden.", 503);
    }
    const row = (await rest<PostRow[]>("posts", { method: "POST", prefer: "return=representation", body: JSON.stringify({ author_id: id, kind, body, group_id: group?.id ?? null, poll_id: pollId, ref_fixture: fixture, ref_team: team, ref_league: league }) }))?.[0];
    if (!row) return fail("Der Beitrag konnte nicht gespeichert werden.", 503);
    // Benachrichtigungen: Erwähnte; Gruppenmitglieder (gebündelt je Gruppe); Follower, wenn der Autor Creator ist (gebündelt je Autor)
    // Erwähnt wird nur, wer den Beitrag auch sehen darf (sonst verrät die Benachrichtigung private Gruppenbeiträge).
    const mentioned = (await idsForNicks(mentionsIn(body))).slice(0, 10);
    for (const who of mentioned) if (await canSeePost(row, who)) await notify(who, "mention", id, "post", row.id, `mention:post:${row.id}`);
    // Viele Empfänger erst nach der Antwort benachrichtigen (in Zehnergruppen), damit das Veröffentlichen nicht an Zeitlimits scheitert.
    after(async () => {
      const batch = async (ids: string[], f: (x: string) => Promise<unknown>) => { for (let i = 0; i < ids.length; i += 10) await Promise.all(ids.slice(i, i + 10).map((x) => f(x).catch(() => {}))); };
      if (group) {
        const mem = await rest<{ device_id: string }[]>(`group_members?group_id=eq.${group.id}&status=eq.active&select=device_id&limit=300`).catch(() => []);
        await batch(mem.map((x) => x.device_id), (x) => notify(x, "group_post", id, "group", group.slug, `group_post:${group.id}`));
      } else if (r.p?.role === "creator") {
        const fol = await rest<{ follower_id: string }[]>(`follows?followee_id=eq.${id}&select=follower_id&limit=300`).catch(() => []);
        await batch(fol.map((x) => x.follower_id), (x) => notify(x, "creator_post", id, "post", row.id, `creator_post:${id}`));
      }
    });
    void award(id, "beitrag", row.id, row.id);
    return json({ ok: true, id: row.id });
  } catch { return fail("Beiträge sind gerade nicht verfügbar.", 503); }
}

/** Bearbeiten: nur der eigene Text. Umfragen und Thesen bleiben unverändert (keine nachträgliche Änderung einer Prognose). */
export async function PATCH(req: Request) {
  const b = await req.json().catch(() => ({}));
  const r = await needProfile(); if (r instanceof Response) return r;
  if (typeof b.id !== "string" || !UUID.test(b.id)) return fail("Ungültig.", 400);
  try {
    const p = await one(b.id);
    if (!p || p.deleted_at) return fail("Diesen Beitrag gibt es nicht mehr.", 404);
    if (p.author_id !== r.d.id) return fail("Nur eigene Beiträge.", 403);
    if (p.poll_id) return fail("Umfragen und Thesen lassen sich nach dem Veröffentlichen nicht mehr ändern.", 409);
    if (p.hidden || (await underReview("post", b.id))) return fail("Gemeldete Beiträge lassen sich bis zur Entscheidung der Moderation nicht bearbeiten.", 409);
    const body = cleanText(b.body, 2000); if (!body) return fail("Schreibe zuerst etwas.", 400);
    const g = await guardWrite(r.d.id, body, { ...POST_LIMIT, perMinute: 10 }); if (g && g.status !== 409) return g;
    await rest(`posts?id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ body, edited_at: new Date().toISOString() }) });
    return json({ ok: true });
  } catch { return fail("Beiträge sind gerade nicht verfügbar.", 503); }
}
/** Löschen: eigene Beiträge (oder Moderation). Weich gelöscht: verschwindet überall, bleibt für Prüfungen im Protokoll nachvollziehbar. */
export async function DELETE(req: Request) {
  const r = await needProfile(); if (r instanceof Response) return r;
  const id = new URL(req.url).searchParams.get("id");
  if (!id || !UUID.test(id)) return fail("Ungültig.", 400);
  try {
    const p = await one(id);
    if (!p || p.deleted_at) return fail("Diesen Beitrag gibt es nicht mehr.", 404);
    const mem = p.group_id ? await membership(p.group_id, r.d.id) : null;
    if (p.author_id !== r.d.id && !canModerate(r.role) && !canModGroup(mem)) return fail("Nur eigene Beiträge.", 403);
    await rest(`posts?id=eq.${id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ deleted_at: new Date().toISOString() }) });
    if (p.author_id !== r.d.id) await logMod(r.d.id, "beitrag_loeschen", "post", id);
    return json({ ok: true });
  } catch { return fail("Beiträge sind gerade nicht verfügbar.", 503); }
}
