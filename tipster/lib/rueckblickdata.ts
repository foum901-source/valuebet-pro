import { pages } from "@/lib/ranking";
import { lastWeek, weekSummary, type RRow, type Week } from "@/lib/rueckblick";
export async function loadWeek(): Promise<Week> {
  const r = lastWeek(), since = new Date(Date.parse(r.from) - 2 * 86400e3).toISOString();
  const rows = await pages<RRow>(`predictions?select=fixture_id,market,selection,model_prob,status,home,away,league,kickoff,result_home,result_away&source=eq.modell&status=in.(gewonnen,verloren)&kickoff=gte.${since}&order=id`, 10);
  return weekSummary(rows, r);
}
