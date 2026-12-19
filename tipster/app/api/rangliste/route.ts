import { who, nickMap } from "@/lib/community";
import { board, dayStreak, levelOf, tierName, isPeriod } from "@/lib/tippspiel";
import { loadScored } from "@/lib/ranking";
export const dynamic = "force-dynamic";
/** Rangliste für heute, diese Woche oder gesamt. Punkte gibt es nur für beendete Spiele mit ausgewertetem Modell-Ergebnis. */
export async function GET(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const p = new URL(req.url).searchParams.get("p"), period = isPeriod(p) ? p : "woche";
  try {
    const { tips, outcomes, scored } = await loadScored();
    const rows = board(scored, period), total = board(scored, "gesamt"), me = total.find((r) => r.device_id === d.id);
    const nicks = await nickMap([...rows.slice(0, 30).map((r) => r.device_id), d.id]), lv = levelOf(me?.points ?? 0);
    return Response.json({ aktiv: true, period, rows: rows.slice(0, 30).map((r, i) => ({ rang: i + 1, nick: nicks.get(r.device_id) ?? "Gast", points: r.points, tips: r.tips, correct: r.correct, mine: r.device_id === d.id, tier: tierName(levelOf(total.find((t) => t.device_id === r.device_id)?.points ?? 0).level) })),
      me: { nick: nicks.get(d.id) ?? null, points: me?.points ?? 0, tips: me?.tips ?? 0, correct: me?.correct ?? 0, level: lv.level, from: lv.from, to: lv.to, tier: tierName(lv.level), dayStreak: dayStreak(tips.filter((t) => t.device_id === d.id).map((t) => t.created_at)), pending: tips.filter((t) => t.device_id === d.id && !outcomes.has(t.fixture_id) && Date.parse(t.kickoff) > Date.now() - 3 * 3600e3).length } });
  } catch { return Response.json({ aktiv: false }); }
}
