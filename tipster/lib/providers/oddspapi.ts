// OddsPapi-Provider (Stake.com-Quoten, Slug "stake"). Struktur live geprüft am 18.12.2026.
// Kontingent Gratis-Tarif: 250 Anfragen pro Monat -> Spiele 6 h, Quoten 3 h gecacht, Quoten nur auf Abruf je Spiel.
import { unstable_cache } from "next/cache";
const BASE = "https://api.oddspapi.io/v4";
export const PREMIER_LEAGUE = 17; // tournamentId, live bestätigt. Weitere Ligen: IDs noch nicht geprüft.
const key = () => { const k = process.env.ODDSPAPI_KEY; if (!k) throw new Error("ODDSPAPI_KEY fehlt"); return k; };
async function get(path: string, params: Record<string, string>, revalidate: number) {
  const url = `${BASE}/${path}?${new URLSearchParams({ ...params, apiKey: key() })}`;
  const r = await fetch(url, { ...(revalidate > 0 ? { next: { revalidate } } : { cache: "no-store" as const }), signal: AbortSignal.timeout(10000) });
  if (r.status === 404) return null;
  if (r.status === 429) throw new Error("OddsPapi: Monatslimit erreicht");
  if (!r.ok) throw new Error(`OddsPapi HTTP ${r.status}`);
  return r.json();
}
export type Fixture = { id: string; home: string; away: string; start: string };
const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
export async function fixtures(tournamentId = PREMIER_LEAGUE, days = 7): Promise<Fixture[]> {
  const j = await get("fixtures", { tournamentId: String(tournamentId), from: day(0), to: day(days) }, 6 * 3600);
  const list: any[] = Array.isArray(j) ? j : j?.data ?? [];
  return list.map((f) => ({ id: f.fixtureId, home: f.participant1Name, away: f.participant2Name, start: f.startTime })).sort((a, b) => a.start.localeCompare(b.start));
}
export type StakeOdds = { x12?: [number, number, number]; dc?: { "1X"?: number; "12"?: number; X2?: number }; btts?: { yes: number; no: number }; totals: Record<string, { over: number; under: number }> };
// Marktnummern aus dem OddsPapi-Katalog (Fußball, Spielzeit): 101 1X2, 104 BTTS, 101902 DC, 106/108/1010/1012/1014 Über/Unter 0,5-4,5.
const TOTALS: Record<string, number> = { "0.5": 106, "1.5": 108, "2.5": 1010, "3.5": 1012, "4.5": 1014 };
export function parseStake(raw: any): StakeOdds {
  const mk = raw?.bookmakerOdds?.stake?.markets ?? {};
  const price = (mid: number, oid: number): number | undefined => {
    const m = mk[String(mid)]; if (!m || m.marketActive === false) return undefined;
    const p = m.outcomes?.[String(oid)]?.players?.["0"]; return p && p.active !== false && p.price > 1 ? Number(p.price) : undefined;
  };
  const out: StakeOdds = { totals: {} };
  const a = [price(101, 101), price(101, 102), price(101, 103)];
  if (a.every(Boolean)) out.x12 = a as [number, number, number];
  const y = price(104, 104), n = price(104, 105); if (y && n) out.btts = { yes: y, no: n };
  out.dc = { "1X": price(101902, 101902), "12": price(101902, 101903), X2: price(101902, 101904) };
  for (const [line, id] of Object.entries(TOTALS)) { const o = price(id, id), u = price(id, id + 1); if (o && u) out.totals[line] = { over: o, under: u }; }
  return out;
}
export async function stakeOdds(fixtureId: string): Promise<StakeOdds | null> {
  const j = await get("odds", { fixtureId, bookmakers: "stake" }, 1800);
  return j ? parseStake(j) : null;
}
/** Quoten samt echtem Abrufzeitpunkt: Zeitstempel und Daten liegen im selben Cache-Eintrag (max. 30 Min. alt). */
export type StampedOdds = { odds: StakeOdds | null; fetchedAt: string };
export const stakeOddsStamped = unstable_cache(
  async (fixtureId: string): Promise<StampedOdds> => {
    const j = await get("odds", { fixtureId, bookmakers: "stake" }, 0);
    return { odds: j ? parseStake(j) : null, fetchedAt: new Date().toISOString() };
  }, ["stake-odds-stamped"], { revalidate: 1800 });
