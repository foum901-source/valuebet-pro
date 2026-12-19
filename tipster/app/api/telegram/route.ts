import { cronAllowed, denied } from "@/lib/cron";
import { rest, dbReady } from "@/lib/db";
import { getDay, topPicks, timeOf } from "@/lib/data";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
type State = { chat_id: number | null; update_offset: number; last_sent: string | null };
const api = (method: string, body: object) => fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
/** Täglich per Cron: merkt sich den ersten Chat, der dem Bot schreibt (nur dieser bekommt Nachrichten), und schickt einmal pro Tag die Modell-Favoriten. */
export async function GET(req: Request) {
  if (!cronAllowed(req)) return denied();
  if (!process.env.TELEGRAM_BOT_TOKEN) return Response.json({ status: "TELEGRAM_BOT_TOKEN fehlt" });
  if (!dbReady()) return Response.json({ status: "Datenbank nicht verbunden" });
  try {
    const [st] = await rest<State[]>("tg_state?id=eq.1&select=chat_id,update_offset,last_sent");
    let { chat_id, update_offset } = st;
    const u = await (await api("getUpdates", { offset: update_offset, timeout: 0, allowed_updates: ["message"] })).json();
    if (!u.ok) return Response.json({ status: "Telegram lehnt den Token ab" });
    for (const x of u.result ?? []) {
      update_offset = x.update_id + 1;
      if (chat_id == null && x.message?.chat?.type === "private") { chat_id = x.message.chat.id; await api("sendMessage", { chat_id, text: "Verbunden. Ab jetzt bekommst du hier die Alarme von ValueBet Pro." }); }
    }
    const today = new Date().toISOString().slice(0, 10);
    let sent = false;
    if (chat_id != null && st.last_sent !== today) {
      const t = await getDay(today.replaceAll("-", "")), picks = topPicks(t.matches, 3);
      const text = picks.length
        ? "Modell-Favoriten heute (Analyse, keine Wettempfehlung):\n\n" + picks.map((p) => `${p.m.home} – ${p.m.away} (${timeOf(p.m.kickoff)})\n${p.market}: ${p.pick}, Modell ${(p.prob * 100).toFixed(0)} %`).join("\n\n")
        : "Heute gibt es keine ausreichend belastbaren Modellwerte.";
      sent = (await (await api("sendMessage", { chat_id, text })).json()).ok === true;
    }
    await rest("tg_state?id=eq.1", { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ chat_id, update_offset, ...(sent ? { last_sent: today } : {}) }) });
    return Response.json({ status: "ok", verbunden: chat_id != null, gesendet: sent });
  } catch (e) { return Response.json({ status: "Fehler", fehler: (e as Error).message }); }
}
