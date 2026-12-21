import { who, nickMap, mutedUntil, addStrike, hoursText } from "@/lib/community";
import { rest } from "@/lib/db";
import { isFixtureId } from "@/lib/votes";
import { hasInsult, hasLink } from "@/lib/moderation";
export const dynamic = "force-dynamic";
type C = { id: string; device_id: string; body: string; created_at: string; parent_id?: string | null };
type R = { comment_id: string; device_id: string; emoji: string };
const EMOJI = ["fire", "shock", "laugh", "sad", "clap"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Antworten (Spalte comments.parent_id) und Reaktionen auf Kommentare (Tabelle comment_reactions) brauchen eine Ergänzung der Datenbank (docs/V62_DATENBANK.sql).
// Solange sie fehlt, laufen Kommentare wie bisher, und die App sagt offen, dass Antworten und Reaktionen noch nicht freigeschaltet sind.
async function load(f: string): Promise<{ rows: C[]; replies: boolean }> {
  try { return { rows: await rest<C[]>(`comments?fixture_id=eq.${encodeURIComponent(f)}&hidden=eq.false&select=id,device_id,body,created_at,parent_id&order=created_at.desc&limit=200`), replies: true }; }
  catch { return { rows: await rest<C[]>(`comments?fixture_id=eq.${encodeURIComponent(f)}&hidden=eq.false&select=id,device_id,body,created_at&order=created_at.desc&limit=200`), replies: false }; }
}
/** In Blöcken zu 40 Kommentaren (kurze Adressen) und seitenweise, damit keine Reaktion stillschweigend fehlt. null heißt: Tabelle fehlt oder Abfrage gescheitert. */
async function reactionsOf(ids: string[]): Promise<R[] | null> {
  const out: R[] = [];
  try {
    for (let i = 0; i < ids.length; i += 40) {
      const part = ids.slice(i, i + 40).join(",");
      for (let off = 0; off < 20000; off += 1000) { const p = await rest<R[]>(`comment_reactions?comment_id=in.(${part})&select=comment_id,device_id,emoji&order=comment_id,device_id&limit=1000&offset=${off}`); out.push(...p); if (p.length < 1000) break; }
    }
    return out;
  } catch { return null; }
}
export async function GET(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const f = new URL(req.url).searchParams.get("f");
  if (!isFixtureId(f)) return Response.json({ text: "Ungültiges Spiel." }, { status: 400 });
  try {
    const { rows, replies } = await load(f), reacts = await reactionsOf(rows.map((r) => r.id));
    const nicks = await nickMap(rows.map((r) => r.device_id)), prof = await rest<{ nick: string }[]>(`profiles?device_id=eq.${d.id}&select=nick&limit=1`);
    const count = (id: string) => Object.fromEntries(EMOJI.map((e) => [e, (reacts ?? []).filter((x) => x.comment_id === id && x.emoji === e).length]));
    return Response.json({ aktiv: true, antworten: replies, reaktionen: reacts !== null, nick: prof[0]?.nick ?? null,
      comments: rows.map((r) => ({ id: r.id, parent: r.parent_id ?? null, nick: nicks.get(r.device_id) ?? "Gast", body: r.body, at: r.created_at, mine: r.device_id === d.id, r: count(r.id), meine: (reacts ?? []).find((x) => x.comment_id === r.id && x.device_id === d.id)?.emoji ?? null })) });
  } catch { return Response.json({ aktiv: false }); }
}
export async function POST(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  try {
    if (b.a === "report") {
      if (typeof b.id !== "string" || !/^[0-9a-f-]{36}$/i.test(b.id)) return Response.json({ text: "Ungültig." }, { status: 400 });
      const c = await rest<{ device_id: string }[]>(`comments?id=eq.${b.id}&select=device_id&limit=1`);
      if (!c[0] || c[0].device_id === d.id) return Response.json({ text: "Das kannst du nicht melden." }, { status: 400 });
      await rest("comment_reports?on_conflict=comment_id,reporter_id", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: JSON.stringify({ comment_id: b.id, reporter_id: d.id }) });
      const n = await rest<unknown[]>(`comment_reports?comment_id=eq.${b.id}&select=reporter_id&limit=10`);
      if (n.length >= 3) await rest(`comments?id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ hidden: true }) });
      return Response.json({ ok: true, ausgeblendet: n.length >= 3 });
    }
    if (b.a === "react") {
      if (typeof b.id !== "string" || !UUID.test(b.id) || (b.emoji !== null && !EMOJI.includes(b.emoji))) return Response.json({ text: "Ungültig." }, { status: 400 });
      // Nur auf sichtbare Kommentare, und nicht während einer Stummschaltung.
      const c = await rest<{ id: string }[]>(`comments?id=eq.${b.id}&hidden=eq.false&select=id&limit=1`);
      if (!c[0]) return Response.json({ text: "Diesen Kommentar gibt es nicht mehr." }, { status: 404 });
      const muted = await mutedUntil(d.id);
      if (muted && b.emoji !== null) return Response.json({ text: `Du bist stummgeschaltet (noch ${hoursText(muted)}).` }, { status: 403 });
      try {
        if (b.emoji === null) await rest(`comment_reactions?comment_id=eq.${b.id}&device_id=eq.${d.id}`, { method: "DELETE", prefer: "return=minimal" });
        else await rest("comment_reactions?on_conflict=comment_id,device_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ comment_id: b.id, device_id: d.id, emoji: b.emoji }) });
      } catch { return Response.json({ text: "Reaktionen auf Kommentare sind noch nicht freigeschaltet." }, { status: 501 }); }
      return Response.json({ ok: true });
    }
    if (!isFixtureId(b.f)) return Response.json({ text: "Ungültiges Spiel." }, { status: 400 });
    const parent = typeof b.parent === "string" && UUID.test(b.parent) ? b.parent : null;
    if (b.parent !== undefined && b.parent !== null && !parent) return Response.json({ text: "Ungültige Antwort." }, { status: 400 });
    const body = typeof b.body === "string" ? b.body.trim().slice(0, 300) : "";
    if (!body) return Response.json({ text: "Schreibe zuerst etwas." }, { status: 400 });
    const prof = await rest<{ nick: string }[]>(`profiles?device_id=eq.${d.id}&select=nick&limit=1`);
    if (!prof[0]) return Response.json({ text: "Wähle zuerst einen Namen (Seite Tippspiel)." }, { status: 409 });
    const until = await mutedUntil(d.id);
    if (until) return Response.json({ text: `Du bist stummgeschaltet (noch ${hoursText(until)}).` }, { status: 403 });
    if (hasInsult(body) || hasLink(body)) { const s = await addStrike(d.id); return Response.json({ text: `Abgelehnt: Beleidigungen und Links sind nicht erlaubt. Verwarnung ${Math.min(s.strikes, 3)} von 3, Pause ${hoursText(s.until)}.` }, { status: 422 }); }
    const last = await rest<{ created_at: string }[]>(`comments?device_id=eq.${d.id}&select=created_at&order=created_at.desc&limit=1`);
    if (last[0] && Date.now() - Date.parse(last[0].created_at) < 10000) return Response.json({ text: "Kurz warten, dann kannst du wieder schreiben." }, { status: 429 });
    if (parent) {
      // Antworten gehen nur auf einen sichtbaren Kommentar desselben Spiels und nur eine Ebene tief (Antwort auf eine Antwort hängt am selben Kommentar).
      let top: C[] = [];
      try { top = await rest<C[]>(`comments?id=eq.${parent}&fixture_id=eq.${encodeURIComponent(b.f)}&hidden=eq.false&select=id,device_id,body,created_at,parent_id&limit=1`); }
      catch { return Response.json({ text: "Antworten sind noch nicht freigeschaltet." }, { status: 501 }); }
      if (!top[0]) return Response.json({ text: "Diesen Kommentar gibt es nicht mehr." }, { status: 404 });
      // Antwort auf eine Antwort: auch der Hauptkommentar muss sichtbar sein, sonst wäre die neue Antwort unsichtbar.
      if (top[0].parent_id) { const root = await rest<{ id: string }[]>(`comments?id=eq.${top[0].parent_id}&fixture_id=eq.${encodeURIComponent(b.f)}&hidden=eq.false&select=id&limit=1`); if (!root[0]) return Response.json({ text: "Diesen Kommentar gibt es nicht mehr." }, { status: 404 }); }
      await rest("comments", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ fixture_id: b.f, device_id: d.id, body, parent_id: top[0].parent_id ?? top[0].id }) });
      return Response.json({ ok: true });
    }
    await rest("comments", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ fixture_id: b.f, device_id: d.id, body }) });
    return Response.json({ ok: true });
  } catch { return Response.json({ text: "Kommentare sind gerade nicht verfügbar." }, { status: 503 }); }
}
