import { cronAllowed, denied } from "@/lib/cron";
import { rest, dbReady } from "@/lib/db";
import { tg, tgReady } from "@/lib/tg";
import { pollUpdates } from "@/lib/tgpoll";
import { dueReminders, resultCandidates, reminderText, resultText, type Reminder } from "@/lib/remind";
import { scoreboardDay } from "@/lib/providers/espn";
import { logError } from "@/lib/errors";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
type State = { chat_id: number | null; update_offset: number };
/** Häufiger Lauf (alle 5 bis 10 Minuten, braucht einen externen Zeitgeber, Vercel Hobby erlaubt nur täglich): Verknüpfungen, Erinnerungen, Endstände. Doppelte Sendungen werden durch sent_at verhindert. */
export async function GET(req: Request) {
  if (!cronAllowed(req)) return denied();
  if (!tgReady()) return Response.json({ status: "TELEGRAM_BOT_TOKEN fehlt" });
  if (!dbReady()) return Response.json({ status: "Datenbank nicht verbunden" });
  const res = { verknuepft: 0, erinnerungen: 0, ergebnisse: 0, fehler: 0 };
  try {
    const [st] = await rest<State[]>("tg_state?id=eq.1&select=chat_id,update_offset");
    const pu = await pollUpdates(st);
    if (!pu.ok) return Response.json({ status: "Telegram lehnt den Token ab" });
    res.verknuepft = pu.verknuepft;
    await rest("tg_state?id=eq.1", { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ chat_id: pu.chat_id, update_offset: pu.update_offset }) });
    const now = Date.now(), from = new Date(now - 12 * 3600e3).toISOString(), to = new Date(now + 181 * 60000).toISOString();
    const rows = await rest<Reminder[]>(`reminders?kickoff=gte.${from}&kickoff=lte.${to}&or=(sent_at.is.null,result_sent_at.is.null)&select=device_id,fixture_id,minutes,kickoff,home,away,sent_at,result_sent_at&order=kickoff.asc&limit=300`);
    const chats = new Map((await rest<{ device_id: string; chat_id: number }[]>(`tg_links?select=device_id,chat_id&limit=1000`)).map((l) => [l.device_id, l.chat_id]));
    const patch = (r: Reminder, b: object) => rest(`reminders?device_id=eq.${r.device_id}&fixture_id=eq.${encodeURIComponent(r.fixture_id)}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify(b) });
    for (const r of dueReminders(rows, now)) {
      const chat = chats.get(r.device_id); if (!chat) continue;
      try { if ((await tg("sendMessage", { chat_id: chat, text: reminderText(r) })).ok) { await patch(r, { sent_at: new Date().toISOString() }); res.erinnerungen++; } else res.fehler++; } catch { res.fehler++; }
    }
    const games = new Map<string, Awaited<ReturnType<typeof scoreboardDay>>>();
    for (const r of resultCandidates(rows, now)) {
      const chat = chats.get(r.device_id); if (!chat) continue;
      const [slug, id] = r.fixture_id.split(":"), day = r.kickoff.slice(0, 10).replaceAll("-", ""), key = `${slug}|${day}`;
      if (!games.has(key)) games.set(key, await scoreboardDay(slug, day).catch(() => []));
      const g = games.get(key)!.find((x) => x.id === `${slug}:${id}`);
      if (!g || g.state !== "post" || g.homeScore == null || g.awayScore == null) continue;
      try { if ((await tg("sendMessage", { chat_id: chat, text: resultText(g.home, g.away, g.homeScore, g.awayScore) })).ok) { await patch(r, { result_sent_at: new Date().toISOString() }); res.ergebnisse++; } else res.fehler++; } catch { res.fehler++; }
    }
    return Response.json({ status: "ok", ...res });
  } catch (e) { logError("erinnerung", e); return Response.json({ status: "Fehler" }); }
}
