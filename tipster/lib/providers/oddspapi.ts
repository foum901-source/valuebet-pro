// OddsPapi-Provider (Stake.com-Quoten, Slug "stake"). STATUS: Grundgerüst, Marktzuordnung folgt nach dem Probe-Lauf.
// Kontingent Gratis-Tarif: 250 Anfragen pro Monat -> nur gezielt abrufen und lange cachen.
const BASE = "https://api.oddspapi.io/v4";
const key = () => { const k = process.env.ODDSPAPI_KEY; if (!k) throw new Error("ODDSPAPI_KEY fehlt"); return k; };
async function get(path: string, params: Record<string, string>, revalidate: number) {
  const url = `${BASE}/${path}?${new URLSearchParams({ ...params, apiKey: key() })}`;
  const r = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(10000) });
  if (r.status === 404) return null; // keine Daten im Zeitraum
  if (r.status === 429) throw new Error("OddsPapi: Limit erreicht, später erneut versuchen");
  if (!r.ok) throw new Error(`OddsPapi HTTP ${r.status}`);
  return r.json();
}
export const fixtures = (tournamentId: number, from: string, to: string) => get("fixtures", { tournamentId: String(tournamentId), from, to }, 6 * 3600);
export const stakeOdds = (fixtureId: string) => get("odds", { fixtureId, bookmakers: "stake" }, 15 * 60);
