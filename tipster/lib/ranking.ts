import { rest } from "@/lib/db";
import { outcomeOf, scoreTips, type Tip, type TipPick, type Scored } from "@/lib/tippspiel";
export async function pages<T>(path: string, max = 20): Promise<T[]> {
  const out: T[] = [];
  for (let off = 0; off < max * 1000; off += 1000) { const p = await rest<T[]>(`${path}&limit=1000&offset=${off}`); out.push(...p); if (p.length < 1000) break; }
  return out;
}
/** Alle Tipps der letzten 200 Tage, bewertet mit den ausgewerteten Ergebnissen des Modells. */
export async function loadScored(): Promise<{ tips: (Tip & { created_at: string })[]; outcomes: Map<string, TipPick>; scored: Scored[] }> {
  const since = new Date(Date.now() - 200 * 86400e3).toISOString();
  const [tips, preds] = await Promise.all([pages<Tip & { created_at: string }>(`tips?select=device_id,fixture_id,pick,prob,kickoff,created_at,copied_from&kickoff=gte.${since}&order=kickoff.desc,device_id.asc,fixture_id.asc`), pages<{ fixture_id: string; selection: string; status: string }>(`predictions?select=fixture_id,selection,status&market=eq.Ergebnis&source=eq.modell&status=in.(gewonnen,verloren)&kickoff=gte.${since}&order=id`, 30)]);
  const byFx = new Map<string, { selection: string; status: string }[]>();
  for (const r of preds) byFx.set(r.fixture_id, [...(byFx.get(r.fixture_id) ?? []), r]);
  const outcomes = new Map<string, TipPick>();
  for (const [f, rows] of byFx) { const o = outcomeOf(rows); if (o) outcomes.set(f, o); }
  return { tips, outcomes, scored: scoreTips(tips, outcomes) };
}
