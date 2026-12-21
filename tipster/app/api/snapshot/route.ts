import { cronAllowed, denied } from "@/lib/cron";
import { rest } from "@/lib/db";
import { getToday } from "@/lib/data";
import { logError } from "@/lib/errors";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
/** Speichert täglich die Modell-Wahrscheinlichkeiten aller Spiele der nächsten 48 Stunden. Daraus lernt die App, sobald die Ergebnisse da sind. */
export async function GET(req: Request) {
  if (!cronAllowed(req)) return denied();
  try {
    const t = await getToday(), until = Date.now() + 48 * 3600e3;
    const rows = t.matches.filter((m) => m.state === "pre" && m.slug !== "nhl" && m.slug !== "nba" && m.model && m.model.quality !== "niedrig" && Date.parse(m.kickoff) < until)
      .flatMap((m) => m.model!.picks.map((p) => ({ fixture_id: m.id, league: m.slug, home: m.home, away: m.away, kickoff: m.kickoff, market: p.market, selection: p.pick.replace(",", "."), odds: Number(p.fair.toFixed(3)), model_prob: Number(p.prob.toFixed(5)), source: "modell" })))
      .filter((r) => r.odds > 1 && r.model_prob > 0 && r.model_prob < 1);
    for (let i = 0; i < rows.length; i += 400) await rest("predictions?on_conflict=fixture_id,market,selection", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: JSON.stringify(rows.slice(i, i + 400)) });
    return Response.json({ spiele: new Set(rows.map((r) => r.fixture_id)).size, tipps: rows.length, geladen: t.matches.length, mitModell: t.matches.filter((m) => m.model).length, fehler: t.errors.slice(0, 8) });
  } catch (e) { logError("snapshot", e); return Response.json({ fehler: "Speichern fehlgeschlagen, Einzelheiten im Server-Log." }, { status: 500 }); }
}
