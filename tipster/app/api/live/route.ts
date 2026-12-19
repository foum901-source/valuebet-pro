import { NextResponse } from "next/server";
import { LEAGUES, scoreboardDayLive } from "@/lib/providers/espn";
import { parseLiveItems, resolveLive } from "@/lib/live";
export const dynamic = "force-dynamic";
/** GET /api/live?ids=<id>|<Anstoß>,... : aktueller Stand je Spiel mit Abrufzeit (Quelle ESPN, 10 s zwischengespeichert). Zugang prüft die Middleware. */
export async function GET(req: Request) {
  const items = parseLiveItems(new URL(req.url).searchParams.get("ids"));
  const res = await resolveLive(items, new Set(LEAGUES.map((l) => l.slug)), (s, d) => scoreboardDayLive(s, d));
  const down = items.length > 0 && !res.items.length && res.failed.length === items.length;
  return NextResponse.json(down ? { text: "Datenquelle nicht erreichbar." } : res, { status: down ? 502 : 200, headers: { "Cache-Control": "no-store" } });
}
