import { timed, summarize, type Check } from "@/lib/health";
import { rest, dbReady } from "@/lib/db";
import { aiReady } from "@/lib/ai";
export const dynamic = "force-dynamic";
// Nur für freigegebene Geräte (Middleware). Zeigt nie Schlüssel, nur ob etwas konfiguriert ist und ob die Quellen antworten.
export async function GET() {
  const checks: Check[] = await Promise.all([
    timed("ESPN", async () => { const r = await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard", { cache: "no-store", signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); }),
    timed("Datenbank", async () => { if (!dbReady()) throw new Error("Schlüssel fehlt"); await rest("predictions?select=id&limit=1"); }),
  ]);
  checks.push({ name: "KI (OpenAI)", ok: aiReady(), note: aiReady() ? "Schlüssel gesetzt (nicht live getestet, spart Kosten)" : "Schlüssel fehlt" });
  checks.push({ name: "Telegram", ok: !!process.env.TELEGRAM_BOT_TOKEN, note: process.env.TELEGRAM_BOT_TOKEN ? "Token gesetzt" : "Token fehlt" });
  checks.push({ name: "Cron-Schutz", ok: !!process.env.CRON_SECRET, note: process.env.CRON_SECRET ? "aktiv" : "CRON_SECRET fehlt" });
  return Response.json({ status: summarize(checks), at: new Date().toISOString(), checks });
}
