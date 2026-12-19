import { who, nickMap, mutedUntil, addStrike, hoursText } from "@/lib/community";
import { rest } from "@/lib/db";
import { isFixtureId } from "@/lib/votes";
import { hasInsult, hasLink } from "@/lib/moderation";
export const dynamic = "force-dynamic";
type C = { id: string; device_id: string; body: string; created_at: string };
export async function GET(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const f = new URL(req.url).searchParams.get("f");
  if (!isFixtureId(f)) return Response.json({ text: "Ungültiges Spiel." }, { status: 400 });
  try {
    const rows = await rest<C[]>(`comments?fixture_id=eq.${encodeURIComponent(f)}&hidden=eq.false&select=id,device_id,body,created_at&order=created_at.desc&limit=100`);
    const nicks = await nickMap(rows.map((r) => r.device_id)), prof = await rest<{ nick: string }[]>(`profiles?device_id=eq.${d.id}&select=nick&limit=1`);
    return Response.json({ aktiv: true, nick: prof[0]?.nick ?? null, comments: rows.map((r) => ({ id: r.id, nick: nicks.get(r.device_id) ?? "Gast", body: r.body, at: r.created_at, mine: r.device_id === d.id })) });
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
    if (!isFixtureId(b.f)) return Response.json({ text: "Ungültiges Spiel." }, { status: 400 });
    const body = typeof b.body === "string" ? b.body.trim().slice(0, 300) : "";
    if (!body) return Response.json({ text: "Schreibe zuerst etwas." }, { status: 400 });
    const prof = await rest<{ nick: string }[]>(`profiles?device_id=eq.${d.id}&select=nick&limit=1`);
    if (!prof[0]) return Response.json({ text: "Wähle zuerst einen Namen (Seite Tippspiel)." }, { status: 409 });
    const until = await mutedUntil(d.id);
    if (until) return Response.json({ text: `Du bist stummgeschaltet (noch ${hoursText(until)}).` }, { status: 403 });
    if (hasInsult(body) || hasLink(body)) { const s = await addStrike(d.id); return Response.json({ text: `Abgelehnt: Beleidigungen und Links sind nicht erlaubt. Verwarnung ${Math.min(s.strikes, 3)} von 3, Pause ${hoursText(s.until)}.` }, { status: 422 }); }
    const last = await rest<{ created_at: string }[]>(`comments?device_id=eq.${d.id}&select=created_at&order=created_at.desc&limit=1`);
    if (last[0] && Date.now() - Date.parse(last[0].created_at) < 10000) return Response.json({ text: "Kurz warten, dann kannst du wieder schreiben." }, { status: 429 });
    await rest("comments", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ fixture_id: b.f, device_id: d.id, body }) });
    return Response.json({ ok: true });
  } catch { return Response.json({ text: "Kommentare sind gerade nicht verfügbar." }, { status: 503 }); }
}
