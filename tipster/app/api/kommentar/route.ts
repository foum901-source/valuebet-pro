// Kommentare zu Spielen (f = Event-ID, für jede Sportart) und zu Beiträgen (p = Beitrags-ID). Eine Tabelle für beides.
// Antworten (eine Ebene, Antworten auf Antworten hängen am selben Hauptkommentar), Gefällt mir und Emoji-Reaktionen, Erwähnungen,
// Bearbeiten und Löschen eigener Kommentare (Löschen blendet Text aus, Antworten bleiben), Melden, Blockieren wirkt auf Anzeige und Benachrichtigung.
import { rest } from "@/lib/db";
import { isFixtureId } from "@/lib/votes";
import { me, needProfile, hiddenFor, profilesOf, author, mentionsIn, idsForNicks, notify, json, fail, canModerate, UUID, underReview } from "@/lib/social/core";
import { cleanText, guardWrite, COMMENT_LIMIT } from "@/lib/social/guard";
import { award } from "@/lib/economy";
import { canSeePost } from "@/lib/social/posts";
export const dynamic = "force-dynamic";
type C = { id: string; device_id: string; body: string; created_at: string; parent_id: string | null; edited_at: string | null; deleted_at: string | null; fixture_id: string | null; post_id: string | null };
type R = { comment_id: string; device_id: string; emoji: string };
const EMOJI = ["like", "fire", "shock", "laugh", "sad", "clap"] as const;
const COLS = "id,device_id,body,created_at,parent_id,edited_at,deleted_at,fixture_id,post_id";
type Target = { col: "fixture_id" | "post_id"; id: string };
function target(f: unknown, p: unknown): Target | null {
  if (isFixtureId(f)) return { col: "fixture_id", id: f };
  if (typeof p === "string" && UUID.test(p)) return { col: "post_id", id: p };
  return null;
}
async function reactionsOf(ids: string[]): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < ids.length; i += 40) {
    const part = ids.slice(i, i + 40).join(",");
    for (let off = 0; off < 20000; off += 1000) { const p = await rest<R[]>(`comment_reactions?comment_id=in.(${part})&select=comment_id,device_id,emoji&order=comment_id,device_id&limit=1000&offset=${off}`); out.push(...p); if (p.length < 1000) break; }
  }
  return out;
}
/** Zugriff auf das Ziel: Spiele sind für alle Freigegebenen offen; Beiträge nur, wenn man sie sehen darf (Gruppe, privates Profil, gelöscht). */
async function mayAccess(t: Target, viewer: string): Promise<{ ok: boolean; owner?: string | null }> {
  if (t.col === "fixture_id") return { ok: true };
  const post = (await rest<{ id: string; author_id: string | null; group_id: string | null; hidden: boolean; deleted_at: string | null }[]>(`posts?id=eq.${t.id}&select=id,author_id,group_id,hidden,deleted_at&limit=1`))[0];
  if (!post || post.hidden || post.deleted_at) return { ok: false };
  return { ok: await canSeePost(post, viewer), owner: post.author_id };
}

export async function GET(req: Request) {
  const m = await me().catch(() => undefined);
  if (m === undefined) return json({ aktiv: false });
  if (!m) return fail("Kein Zugang.", 401);
  const sp = new URL(req.url).searchParams, t = target(sp.get("f"), sp.get("p")), sort = sp.get("sort") === "beliebt" ? "beliebt" : sp.get("sort") === "live" ? "live" : "neueste";
  if (!t) return fail("Ungültiges Ziel.", 400);
  try {
    if (!(await mayAccess(t, m.d.id)).ok) return fail("Diesen Beitrag gibt es nicht oder du darfst ihn nicht sehen.", 404);
    const [rows, hidden] = await Promise.all([rest<C[]>(`comments?${t.col}=eq.${encodeURIComponent(t.id)}&hidden=eq.false&select=${COLS}&order=created_at.desc&limit=300`), hiddenFor(m.d.id)]);
    const visible = rows.filter((r) => !hidden.has(r.device_id));
    const reacts = await reactionsOf(visible.map((r) => r.id)), profs = await profilesOf(visible.map((r) => r.device_id));
    const count = (id: string) => Object.fromEntries(EMOJI.map((e) => [e, reacts.filter((x) => x.comment_id === id && x.emoji === e).length]));
    const items = visible.map((r) => {
      const a = author(profs, r.device_id), gone = !!r.deleted_at;
      return { id: r.id, parent: r.parent_id, nick: gone ? null : a.nick, avatar: gone ? null : a.avatar, creator: !gone && a.creator, verified: !gone && a.verified, body: gone ? null : r.body, deleted: gone, edited: !!r.edited_at, at: r.created_at, mine: r.device_id === m.d.id, r: count(r.id), score: reacts.filter((x) => x.comment_id === r.id).length, meine: reacts.find((x) => x.comment_id === r.id && x.device_id === m.d.id)?.emoji ?? null };
    });
    // Sortierung der Hauptkommentare: beliebt = Reaktionen plus Antworten, neueste = Zeit, live = letzte 30 Minuten zuerst und dann Zeit.
    const replies = (id: string) => items.filter((x) => x.parent === id).length;
    const tops = items.filter((x) => !x.parent), since = Date.now() - 30 * 60e3;
    tops.sort((a, b) => sort === "beliebt" ? b.score + replies(b.id) - (a.score + replies(a.id)) || b.at.localeCompare(a.at) : sort === "live" ? Number(Date.parse(b.at) >= since) - Number(Date.parse(a.at) >= since) || b.at.localeCompare(a.at) : b.at.localeCompare(a.at));
    const ordered = tops.flatMap((t0) => [t0, ...items.filter((x) => x.parent === t0.id).sort((a, b) => a.at.localeCompare(b.at))]);
    // Gelöschte Hauptkommentare ohne Antworten verschwinden ganz.
    const shown = ordered.filter((x) => !(x.deleted && !x.parent && replies(x.id) === 0));
    return json({ aktiv: true, antworten: true, reaktionen: true, nick: m.p?.nick ?? null, sort, mod: canModerate(m.role), comments: shown, teilnehmer: new Set(visible.filter((r) => !r.deleted_at).map((r) => r.device_id)).size });
  } catch { return json({ aktiv: false }); }
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const m = await needProfile(); if (m instanceof Response) {
    // Reagieren geht auch ohne Profilnamen; Melden braucht ein Profil (Schutz vor Massenmeldungen)
    if (m.status !== 409 || b.a !== "react") return m;
  }
  const mm = m instanceof Response ? await me() : m; if (!mm) return fail("Kein Zugang.", 401);
  const id = mm.d.id;
  try {
    if (b.a === "report") {
      if (typeof b.id !== "string" || !UUID.test(b.id)) return fail("Ungültig.", 400);
      const c = (await rest<C[]>(`comments?id=eq.${b.id}&select=${COLS}&limit=1`))[0];
      if (!c || c.device_id === id) return fail("Das kannst du nicht melden.", 400);
      if (c.post_id && !(await mayAccess({ col: "post_id", id: c.post_id }, id)).ok) return fail("Das kannst du nicht melden.", 404);
      const reason = cleanText(b.reason, 300) || null;
      await rest("reports?on_conflict=target_type,target_id,reporter_id", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: JSON.stringify({ target_type: "comment", target_id: b.id, reporter_id: id, reason }) });
      await rest("comment_reports?on_conflict=comment_id,reporter_id", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: JSON.stringify({ comment_id: b.id, reporter_id: id }) }).catch(() => {});
      const n = await rest<unknown[]>(`reports?target_type=eq.comment&target_id=eq.${b.id}&status=eq.open&select=id&limit=10`);
      // Drei Meldungen blenden vorläufig aus, bis Moderation entscheidet.
      if (n.length >= 3) await rest(`comments?id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ hidden: true }) });
      return json({ ok: true, ausgeblendet: n.length >= 3 });
    }
    if (b.a === "react") {
      if (typeof b.id !== "string" || !UUID.test(b.id) || (b.emoji !== null && !EMOJI.includes(b.emoji))) return fail("Ungültig.", 400);
      const c = (await rest<C[]>(`comments?id=eq.${b.id}&hidden=eq.false&select=${COLS}&limit=1`))[0];
      if (!c || c.deleted_at) return fail("Diesen Kommentar gibt es nicht mehr.", 404);
      const t: Target = c.fixture_id ? { col: "fixture_id", id: c.fixture_id } : { col: "post_id", id: c.post_id! };
      if (!(await mayAccess(t, id)).ok) return fail("Diesen Kommentar gibt es nicht mehr.", 404);
      if ((await hiddenFor(id)).has(c.device_id)) return fail("Du hast diese Person blockiert oder sie dich.", 403);
      if (b.emoji === null) await rest(`comment_reactions?comment_id=eq.${b.id}&device_id=eq.${id}`, { method: "DELETE", prefer: "return=minimal" });
      else {
        const before = (await rest<{ emoji: string }[]>(`comment_reactions?comment_id=eq.${b.id}&device_id=eq.${id}&select=emoji&limit=1`))[0];
        await rest("comment_reactions?on_conflict=comment_id,device_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ comment_id: b.id, device_id: id, emoji: b.emoji }) });
        if (!before) void notify(c.device_id, "reaction", id, "comment", c.id, `reaction:comment:${c.id}`);
      }
      return json({ ok: true });
    }
    if (b.a === "edit" || b.a === "delete") {
      if (typeof b.id !== "string" || !UUID.test(b.id)) return fail("Ungültig.", 400);
      const c = (await rest<C[]>(`comments?id=eq.${b.id}&select=${COLS}&limit=1`))[0];
      if (!c || c.deleted_at) return fail("Diesen Kommentar gibt es nicht mehr.", 404);
      if (c.device_id !== id && !(b.a === "delete" && canModerate(mm.role))) return fail("Nur eigene Kommentare.", 403);
      if (b.a === "delete") {
        // Weich löschen: Text verschwindet, Antworten anderer bleiben im Zusammenhang erhalten.
        await rest(`comments?id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ deleted_at: new Date().toISOString() }) });
        return json({ ok: true });
      }
      const hid = (await rest<{ hidden: boolean }[]>(`comments?id=eq.${b.id}&select=hidden&limit=1`))[0]?.hidden;
      if (hid || (await underReview("comment", b.id))) return fail("Gemeldete Kommentare lassen sich bis zur Entscheidung der Moderation nicht bearbeiten.", 409);
      const body = cleanText(b.body, 300); if (!body) return fail("Schreibe zuerst etwas.", 400);
      const g = await guardWrite(id, body, { ...COMMENT_LIMIT, perMinute: 10 }); if (g && g.status !== 409) return g;
      await rest(`comments?id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ body, edited_at: new Date().toISOString() }) });
      return json({ ok: true });
    }
    const t = target(b.f, b.p); if (!t) return fail("Ungültiges Ziel.", 400);
    const acc = await mayAccess(t, id); if (!acc.ok) return fail("Diesen Beitrag gibt es nicht oder du darfst ihn nicht sehen.", 404);
    const parent = typeof b.parent === "string" && UUID.test(b.parent) ? b.parent : null;
    if (b.parent !== undefined && b.parent !== null && !parent) return fail("Ungültige Antwort.", 400);
    const body = cleanText(b.body, 300); if (!body) return fail("Schreibe zuerst etwas.", 400);
    const g = await guardWrite(id, body, COMMENT_LIMIT); if (g) return g;
    let parentRow: C | null = null;
    if (parent) {
      const top = (await rest<C[]>(`comments?id=eq.${parent}&${t.col}=eq.${encodeURIComponent(t.id)}&hidden=eq.false&select=${COLS}&limit=1`))[0];
      if (!top) return fail("Diesen Kommentar gibt es nicht mehr.", 404);
      if (top.parent_id) { const root = (await rest<C[]>(`comments?id=eq.${top.parent_id}&hidden=eq.false&select=${COLS}&limit=1`))[0]; if (!root) return fail("Diesen Kommentar gibt es nicht mehr.", 404); parentRow = root; }
      else parentRow = top;
      if ((await hiddenFor(id)).has(top.device_id)) return fail("Du hast diese Person blockiert oder sie dich.", 403);
      // Antwortet man auf eine Antwort, bekommt deren Autor die Benachrichtigung, sonst der Hauptkommentar.
      parentRow = { ...parentRow, device_id: top.device_id };
    }
    const row = (await rest<C[]>("comments", { method: "POST", prefer: "return=representation", body: JSON.stringify({ [t.col]: t.id, device_id: id, body, parent_id: parentRow ? (parentRow.parent_id ?? parentRow.id) : null }) }))?.[0];
    const cid = row?.id ?? "";
    // Benachrichtigungen: Antwort an den Autor des Kommentars, Kommentar am Beitrag an dessen Autor, Erwähnungen an die Genannten.
    const notified = new Set<string>();
    if (parentRow) { await notify(parentRow.device_id, "reply", id, t.col === "post_id" ? "post" : "fixture", t.id, `reply:${parentRow.id}`); notified.add(parentRow.device_id); }
    else if (t.col === "post_id" && acc.owner) { await notify(acc.owner, "reply", id, "post", t.id, `reply:post:${t.id}`); notified.add(acc.owner); }
    // Erwähnte nur, wenn sie das Ziel sehen dürfen (Beiträge in privaten Gruppen oder von privaten Profilen).
    for (const who of (await idsForNicks(mentionsIn(body))).slice(0, 10)) if (!notified.has(who) && (await mayAccess(t, who)).ok) await notify(who, "mention", id, t.col === "post_id" ? "post" : "fixture", t.id, `mention:${cid}`);
    void award(id, "kommentar", `kommentar:${cid}`, cid);
    return json({ ok: true, id: cid });
  } catch { return fail("Kommentare sind gerade nicht verfügbar.", 503); }
}
