import { who } from "@/lib/community";
import { rest } from "@/lib/db";
import { findMatchForAction, SourceDown } from "@/lib/data";
import { isFixtureId, votingOpen } from "@/lib/votes";
import { parseMinutes } from "@/lib/remind";
export const dynamic = "force-dynamic";
/** Läuft der häufige Erinnerungsdienst (/api/erinnerung alle 5 bis 10 Minuten)? Vercel Hobby kann das nicht selbst; der Betreiber setzt REMINDERS_LIVE=1, sobald ein Zeitgeber läuft. Ohne das wird keine Zustellung als aktiv gezeigt. */
const remindersLive = () => process.env.REMINDERS_LIVE === "1";
/** Meine Erinnerungen (alle oder zu einem Spiel) und ob Telegram verknüpft ist. */
export async function GET(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const f = new URL(req.url).searchParams.get("f");
  if (f !== null && !isFixtureId(f)) return Response.json({ text: "Ungültiges Spiel." }, { status: 400 });
  try {
    const [rows, link] = await Promise.all([rest<{ fixture_id: string; minutes: number; kickoff: string; home: string | null; away: string | null; sent_at: string | null }[]>(`reminders?device_id=eq.${d.id}${f ? `&fixture_id=eq.${encodeURIComponent(f)}` : "&order=kickoff.asc"}&select=fixture_id,minutes,kickoff,home,away,sent_at&limit=100`), rest<unknown[]>(`tg_links?device_id=eq.${d.id}&select=device_id&limit=1`)]);
    return Response.json({ aktiv: true, telegram: link.length > 0, zustellung: remindersLive(), reminders: rows });
  } catch { return Response.json({ aktiv: false }); }
}
export async function POST(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!isFixtureId(b.f)) return Response.json({ text: "Ungültiges Spiel." }, { status: 400 });
  try {
    const q = `reminders?device_id=eq.${d.id}&fixture_id=eq.${encodeURIComponent(b.f)}`;
    if (b.off) { await rest(q, { method: "DELETE", prefer: "return=minimal" }); return Response.json({ ok: true, off: true }); }
    const minutes = parseMinutes(b.minutes); if (minutes === null) return Response.json({ text: "Minuten: eine Zahl von 1 bis 180." }, { status: 400 });
    const m = await findMatchForAction(b.f, b.d).catch((e) => { if (e instanceof SourceDown) return "down" as const; throw e; });
    if (m === "down") return Response.json({ text: "Die Spieldaten sind gerade nicht erreichbar. Bitte gleich noch einmal versuchen." }, { status: 503 });
    if (!m || !votingOpen(m.state, m.kickoff)) return Response.json({ text: "Erinnerung nur für Spiele, die noch nicht begonnen haben." }, { status: 409 });
    await rest("reminders?on_conflict=device_id,fixture_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ device_id: d.id, fixture_id: b.f, minutes, kickoff: m.kickoff, home: m.home, away: m.away, sent_at: null, result_sent_at: null }) });
    // Ob zugestellt werden kann, gehört zur Antwort: ohne Telegram-Verknüpfung ist die Erinnerung gespeichert, aber nicht zustellbar.
    const link = await rest<unknown[]>(`tg_links?device_id=eq.${d.id}&select=device_id&limit=1`).catch(() => null);
    return Response.json({ ok: true, telegram: link === null ? null : link.length > 0, zustellung: remindersLive() });
  } catch { return Response.json({ text: "Erinnerungen sind gerade nicht verfügbar." }, { status: 503 }); }
}
