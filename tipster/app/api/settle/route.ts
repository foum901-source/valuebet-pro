import { rest, type Prediction } from "@/lib/db";
import { scoreboardDay } from "@/lib/providers/espn";
import { sameTeam } from "@/lib/value";
import { won } from "@/lib/settle";
export const dynamic = "force-dynamic";
/** Trägt nach Spielende die Ergebnisse ein (täglich per Vercel-Cron, kann auch von Hand aufgerufen werden). */
export async function GET() {
  try {
    const cutoff = new Date(Date.now() - 3 * 3600e3).toISOString();
    const open = await rest<Prediction[]>(`predictions?status=eq.offen&kickoff=lt.${cutoff}&limit=200`);
    const groups = new Map<string, Prediction[]>();
    for (const p of open) { const k = `${p.league}|${p.kickoff.slice(0, 10).replaceAll("-", "")}`; groups.set(k, [...(groups.get(k) ?? []), p]); }
    let done = 0, skipped = 0;
    for (const [k, list] of groups) {
      const [slug, day] = k.split("|");
      const games = await scoreboardDay(slug, day).catch(() => []);
      for (const p of list) {
        const g = games.find((m) => m.state === "post" && sameTeam(m.home, p.home) && sameTeam(m.away, p.away));
        if (!g || g.homeScore == null || g.awayScore == null) { skipped++; continue; }
        const w = won(p.market, p.selection, g.homeScore, g.awayScore);
        if (w === null) { skipped++; continue; }
        await rest(`predictions?id=eq.${p.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ status: w ? "gewonnen" : "verloren", result_home: g.homeScore, result_away: g.awayScore, settled_at: new Date().toISOString() }) });
        done++;
      }
    }
    return Response.json({ geprueft: open.length, eingetragen: done, offen_geblieben: skipped });
  } catch (e) { return Response.json({ fehler: (e as Error).message }, { status: 500 }); }
}
