import { who, nickMap } from "@/lib/community";
import { rest } from "@/lib/db";
import { board, dayStreak, levelOf, outcomeOf, scoreTips, tierName, isPeriod, type Tip, type TipPick } from "@/lib/tippspiel";
export const dynamic = "force-dynamic";
async function all<T>(path: string, max = 20): Promise<T[]> {
  const out: T[] = [];
  for (let off = 0; off < max * 1000; off += 1000) { const p = await rest<T[]>(`${path}&limit=1000&offset=${off}`); out.push(...p); if (p.length < 1000) break; }
  return out;
}
/** Rangliste für heute, diese Woche oder gesamt. Punkte gibt es nur für beendete Spiele mit ausgewertetem Modell-Ergebnis. */
export async function GET(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const p = new URL(req.url).searchParams.get("p"), period = isPeriod(p) ? p : "woche";
  try {
    const since = new Date(Date.now() - 200 * 86400e3).toISOString();
    const [tips, preds] = await Promise.all([all<Tip & { created_at: string }>(`tips?select=device_id,fixture_id,pick,prob,kickoff,created_at,copied_from&kickoff=gte.${since}&order=kickoff.asc,device_id.asc,fixture_id.asc`), all<{ fixture_id: string; selection: string; status: string }>(`predictions?select=fixture_id,selection,status&market=eq.Ergebnis&source=eq.modell&status=in.(gewonnen,verloren)&kickoff=gte.${since}&order=id`, 30)]);
    const byFx = new Map<string, { selection: string; status: string }[]>();
    for (const r of preds) byFx.set(r.fixture_id, [...(byFx.get(r.fixture_id) ?? []), r]);
    const outcomes = new Map<string, TipPick>();
    for (const [f, rows] of byFx) { const o = outcomeOf(rows); if (o) outcomes.set(f, o); }
    const scored = scoreTips(tips, outcomes), rows = board(scored, period), total = board(scored, "gesamt"), me = total.find((r) => r.device_id === d.id);
    const nicks = await nickMap([...rows.slice(0, 30).map((r) => r.device_id), d.id]), lv = levelOf(me?.points ?? 0);
    return Response.json({ aktiv: true, period, rows: rows.slice(0, 30).map((r, i) => ({ rang: i + 1, nick: nicks.get(r.device_id) ?? "Gast", points: r.points, tips: r.tips, correct: r.correct, mine: r.device_id === d.id, tier: tierName(levelOf(total.find((t) => t.device_id === r.device_id)?.points ?? 0).level) })),
      me: { nick: nicks.get(d.id) ?? null, points: me?.points ?? 0, tips: me?.tips ?? 0, correct: me?.correct ?? 0, level: lv.level, from: lv.from, to: lv.to, tier: tierName(lv.level), dayStreak: dayStreak(tips.filter((t) => t.device_id === d.id).map((t) => t.created_at)), pending: tips.filter((t) => t.device_id === d.id && !outcomes.has(t.fixture_id) && Date.parse(t.kickoff) > Date.now() - 3 * 3600e3).length } });
  } catch { return Response.json({ aktiv: false }); }
}
