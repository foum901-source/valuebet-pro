import { NextResponse } from "next/server";
import { LEAGUES, scoreboardDayLive } from "@/lib/providers/espn";
import { parseLiveItems, liveFrom, liveDates, type LiveState } from "@/lib/live";
export const dynamic = "force-dynamic";
/** GET /api/live?ids=<id>|<Anstoß>,... : aktueller Stand (Quelle ESPN, 10 s zwischengespeichert). Zugang prüft die Middleware. */
export async function GET(req: Request) {
  const items = parseLiveItems(new URL(req.url).searchParams.get("ids"));
  const known = new Set(LEAGUES.map((l) => l.slug));
  const out: LiveState[] = []; let fetchedAt = "", failed = 0;
  const cache = new Map<string, Promise<{ matches: Awaited<ReturnType<typeof scoreboardDayLive>>["matches"]; fetchedAt: string } | null>>();
  const day = (slug: string, d: string) => { const k = `${slug}/${d}`; if (!cache.has(k)) cache.set(k, scoreboardDayLive(slug, d).catch(() => null)); return cache.get(k)!; };
  await Promise.all(items.map(async (it) => {
    const slug = it.id.split(":")[0];
    if (!known.has(slug)) return;
    for (const d of liveDates(it.kickoff)) {
      const r = await day(slug, d);
      if (!r) { failed++; continue; }
      const m = r.matches.find((x) => x.id === it.id);
      if (m) { out.push(liveFrom(m)); if (r.fetchedAt > fetchedAt) fetchedAt = r.fetchedAt; return; }
    }
  }));
  if (items.length && !out.length && failed) return NextResponse.json({ text: "Datenquelle nicht erreichbar." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ items: out, fetchedAt }, { headers: { "Cache-Control": "no-store" } });
}
