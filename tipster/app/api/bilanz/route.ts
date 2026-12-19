import { rest, dbReady } from "@/lib/db";
import { toCsv, type BRow } from "@/lib/bilanz";
export const dynamic = "force-dynamic";
/** CSV der ausgewerteten Modell-Vorhersagen. Nur für freigegebene Geräte (Middleware). Keine Quoten, keine Gerätedaten. */
export async function GET() {
  if (!dbReady()) return new Response("Datenbank nicht verbunden.", { status: 503 });
  try {
    const rows: BRow[] = [];
    for (let off = 0; off < 100000; off += 1000) {
      const page = await rest<BRow[]>(`predictions?select=fixture_id,market,selection,model_prob,status,league,kickoff,home,away&source=eq.modell&status=in.(gewonnen,verloren)&order=kickoff.asc,id.asc&limit=1000&offset=${off}`);
      rows.push(...page); if (page.length < 1000) break;
    }
    return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="valuebet-bilanz.csv"', "cache-control": "no-store" } });
  } catch { return new Response("Export gerade nicht möglich.", { status: 502 }); }
}
