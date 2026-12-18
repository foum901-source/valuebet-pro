// Supabase über die REST-Schnittstelle (kein Zusatzpaket nötig). Schlüssel nur serverseitig: SUPABASE_SECRET_KEY.
const URL_ = process.env.SUPABASE_URL ?? "https://sxszjyligeekinkkawxv.supabase.co";
const KEY = () => (process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim();
export const dbReady = () => !!KEY();
export async function rest<T = unknown>(path: string, init: RequestInit & { prefer?: string } = {}): Promise<T> {
  const key = KEY();
  if (!key) throw new Error("SUPABASE_SECRET_KEY fehlt");
  const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
  if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;
  if (init.prefer) headers.Prefer = init.prefer;
  const r = await fetch(`${URL_}/rest/v1/${path}`, { ...init, headers: { ...headers, ...(init.headers as Record<string, string>) }, cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`Datenbank HTTP ${r.status}`);
  const t = await r.text();
  return (t ? JSON.parse(t) : null) as T;
}
export type Prediction = { id: string; fixture_id: string; league: string; home: string; away: string; kickoff: string; market: string; selection: string; odds: number; model_prob: number; ev: number | null; stake_pct: number | null; ai_comment: string | null; status: "offen" | "gewonnen" | "verloren" | "void"; result_home: number | null; result_away: number | null };
export type Cal = { market: string; league: string; n: number; erwartet: number | null; tatsaechlich: number | null; einheiten_gewinn: number };
export const loadCalibration = () => rest<Cal[]>("calibration?select=*");
export const openTips = (limit = 10) => rest<Prediction[]>(`predictions?status=eq.offen&kickoff=gte.${new Date().toISOString()}&order=ev.desc.nullslast&limit=${limit}`);
export const recentSettled = (limit = 15) => rest<Prediction[]>(`predictions?status=in.(gewonnen,verloren)&order=settled_at.desc&limit=${limit}`);
export async function saveTips(rows: Omit<Prediction, "id" | "status" | "result_home" | "result_away" | "ai_comment">[]) {
  if (!rows.length) return;
  await rest("predictions?on_conflict=fixture_id,market,selection", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: JSON.stringify(rows) });
}
