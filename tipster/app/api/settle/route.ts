import { cronAllowed, denied } from "@/lib/cron";
import { rest, type Prediction } from "@/lib/db";
import { scoreboardDay } from "@/lib/providers/espn";
import { sameTeam } from "@/lib/value";
import { won } from "@/lib/settle";
import { logError } from "@/lib/errors";
import { settleDuels, rewardTips } from "@/lib/social/duels";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
/** Trägt nach Spielende die Ergebnisse ein (täglich per Vercel-Cron, kann auch von Hand aufgerufen werden). */
export async function GET(req: Request) {
  if (!cronAllowed(req)) return denied();
  try {
    const cutoff = new Date(Date.now() - 3 * 3600e3).toISOString();
    // Nur die letzten 4 Tage (verlegte oder abgesagte Spiele sollen die Warteschlange nicht verstopfen), älteste zuerst, bis 2000 pro Lauf.
    const since = new Date(Date.now() - 4 * 86400e3).toISOString();
    const open = await rest<Prediction[]>(`predictions?status=eq.offen&kickoff=lt.${cutoff}&kickoff=gte.${since}&order=kickoff.asc&limit=2000`);
    const groups = new Map<string, Prediction[]>();
    for (const p of open) { const k = `${p.league}|${p.kickoff.slice(0, 10).replaceAll("-", "")}`; groups.set(k, [...(groups.get(k) ?? []), p]); }
    let done = 0, skipped = 0, failed = 0;
    const updates: Promise<unknown>[] = [];
    for (const [k, list] of groups) {
      const [slug, day] = k.split("|");
      const games = await scoreboardDay(slug, day).catch(() => []);
      for (const p of list) {
        const g = games.find((m) => m.state === "post" && sameTeam(m.home, p.home) && sameTeam(m.away, p.away));
        if (!g || g.homeScore == null || g.awayScore == null) { skipped++; continue; }
        const w = won(p.market, p.selection, g.homeScore, g.awayScore);
        if (w === null) { skipped++; continue; }
        updates.push(rest(`predictions?id=eq.${p.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ status: w ? "gewonnen" : "verloren", result_home: g.homeScore, result_away: g.awayScore, settled_at: new Date().toISOString() }) }).then(() => { done++; }, () => { failed++; }));
        if (updates.length >= 25) { await Promise.all(updates); updates.length = 0; }
      }
    }
    await Promise.all(updates);
    // Danach Fan-Duelle und Credits für richtige Tipps. Ein Fehler hier macht die Auswertung der Vorhersagen nicht ungeschehen.
    const duelle = await settleDuels().catch((e) => { logError("settle-duelle", e); return null; });
    const tippCredits = await rewardTips().catch((e) => { logError("settle-tipps", e); return null; });
    return Response.json({ geprueft: open.length, eingetragen: done, offen_geblieben: skipped, fehlgeschlagen: failed, duelle, tippCredits });
  } catch (e) { logError("settle", e); return Response.json({ fehler: "Auswertung fehlgeschlagen, Einzelheiten im Server-Log." }, { status: 500 }); }
}
