// Geräte-Freigabe: Jedes Gerät fragt einmal Zugang an, der Admin gibt es frei, danach bleibt es 1 Jahr angemeldet.
import { rest } from "./db";
export const COOKIE = "tp_dev";
export type Device = { id: string; name: string; status: "wartet" | "freigegeben" | "abgelehnt" | "gesperrt"; is_admin: boolean; valid_until: string | null };
/** Freigegeben UND nicht abgelaufen (kein Datum = unbegrenzt). */
export const active = (d: Device | null | undefined) => !!d && d.status === "freigegeben" && (!d.valid_until || new Date(d.valid_until).getTime() > Date.now());
export async function hash(token: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(32))).map((b) => b.toString(16).padStart(2, "0")).join("");
export async function deviceByToken(token: string | undefined): Promise<Device | null> {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const r = await rest<Device[]>(`devices?token_hash=eq.${await hash(token)}&select=id,name,status,is_admin,valid_until&limit=1`);
  return r[0] ?? null;
}
export const deviceLabel = (ua: string | null) => /iPad/.test(ua ?? "") ? "iPad" : /iPhone/.test(ua ?? "") ? "iPhone" : /Android/.test(ua ?? "") ? "Android" : /Windows/.test(ua ?? "") ? "Windows" : /Macintosh/.test(ua ?? "") ? "Mac" : "Unbekanntes Gerät";
