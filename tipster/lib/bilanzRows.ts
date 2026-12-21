// Alle ausgewerteten Modellvorhersagen (für Modellgüte und Analysen-Einstieg). Für alle gleich und teuer: höchstens alle 5 Minuten neu.
import { rest } from "@/lib/db";
import { memo } from "@/lib/memo";
import type { BRow } from "@/lib/bilanz";
/** Supabase liefert höchstens 1000 Zeilen pro Abfrage, deshalb seitenweise laden (stabile Sortierung nach id). */
async function loadRows(): Promise<BRow[]> {
  const out: BRow[] = [];
  for (let off = 0; off < 100000; off += 1000) {
    const page = await rest<BRow[]>(`predictions?select=fixture_id,market,selection,model_prob,status,league,kickoff,settled_at&source=eq.modell&status=in.(gewonnen,verloren)&order=id&limit=1000&offset=${off}`);
    out.push(...page); if (page.length < 1000) break;
  }
  return out;
}
export const loadBilanzRows = async () => [...(await memo("bilanz:rows", 5 * 60e3, loadRows))];
