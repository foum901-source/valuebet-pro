import { cookies } from "next/headers";
import { COOKIE, deviceByToken, active, type Device } from "@/lib/auth";
import { rest } from "@/lib/db";
/** Angemeldetes, freigegebenes Gerät oder null. */
export const who = async (): Promise<Device | null> => { const d = await deviceByToken((await cookies()).get(COOKIE)?.value ?? "").catch(() => null); return d && active(d) ? d : null; };
export const nickMap = async (ids: string[]): Promise<Map<string, string>> => {
  const u = [...new Set(ids)].filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 200);
  if (!u.length) return new Map();
  const rows = await rest<{ device_id: string; nick: string }[]>(`profiles?device_id=in.(${u.join(",")})&select=device_id,nick&limit=200`).catch(() => []);
  return new Map(rows.map((r) => [r.device_id, r.nick]));
};
import { isMuted, penaltyHours } from "@/lib/moderation";
/** Ende der Stummschaltung (ISO) oder null. */
export async function mutedUntil(id: string): Promise<string | null> {
  /* Bei Datenbankfehler wird geworfen (fail-closed): Aufrufer antworten dann mit 503 statt jemanden schreiben zu lassen. */
  const r = await rest<{ until: string | null }[]>(`penalties?device_id=eq.${id}&select=until&limit=1`);
  return isMuted(r[0]?.until) ? r[0]!.until : null;
}
/** Neue Verwarnung: 1. Mal 1 Stunde, 2. Mal 3 Stunden, ab dem 3. Mal 6 Stunden. */
export async function addStrike(id: string): Promise<{ strikes: number; until: string }> {
  const r = await rest<{ strikes: number; until: string | null }[]>(`penalties?device_id=eq.${id}&select=strikes,until&limit=1`).catch(() => []);
  const strikes = (r[0]?.strikes ?? 0) + 1, fresh = new Date(Date.now() + penaltyHours(strikes) * 3600e3).toISOString();
  const until = r[0]?.until && r[0].until > fresh ? r[0].until : fresh; // Verwarnung verkürzt nie eine laufende längere Sperre
  await rest("penalties?on_conflict=device_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ device_id: id, strikes, until, updated_at: new Date().toISOString() }) });
  return { strikes, until };
}
export const hoursText = (until: string) => { const m = Math.max(1, Math.ceil((Date.parse(until) - Date.now()) / 60000)); return m >= 60 ? `${Math.ceil(m / 60)} Stunde(n)` : `${m} Minute(n)`; };
