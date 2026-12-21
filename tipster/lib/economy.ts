// Fan-Credits-Ökonomie und PRO AI (V7.3). Alle Preise und Belohnungen stehen hier zentral; die Datenbank erzwingt Kontostand,
// Tageslimit und Eindeutigkeit (Funktionen award_credits und redeem_credits, Tabelle credit_ledger).
// Credits haben keinen Geldwert: nie kaufbar, keine Auszahlung, keine Einsätze. Premium vergibt keine Verwaltungsrechte.
import { rest } from "@/lib/db";

import { EARN, type EarnReason } from "@/lib/economy-config";
export * from "@/lib/economy-config";

/** Gutschrift mit Tageslimit und Schutz gegen doppelte Buchung (gleicher Schlüssel = keine zweite Gutschrift). Nie werfend. */
/** Gutschrift; false heißt: schon gebucht oder Tageslimit erreicht. Datenbankfehler werfen (für Läufe, die es erneut versuchen müssen). */
export async function awardOrThrow(device: string, reason: EarnReason, key: string, ref?: string | null): Promise<boolean> {
  const r = EARN[reason];
  return (await rest<boolean>("rpc/award_credits", { method: "POST", body: JSON.stringify({ p_device: device, p_delta: r.delta, p_reason: reason, p_ref: ref ?? null, p_key: `${reason}:${key}`.slice(0, 160), p_daily_cap: r.cap }) })) === true;
}
/** Gutschrift nebenbei (Kommentar, Beitrag): ein Fehler darf die eigentliche Aktion nicht scheitern lassen. */
export async function award(device: string, reason: EarnReason, key: string, ref?: string | null): Promise<boolean> {
  try { return await awardOrThrow(device, reason, key, ref); } catch { return false; }
}
export async function balanceOf(device: string): Promise<number> {
  let sum = 0;
  for (let off = 0; off < 100000; off += 1000) { const p = await rest<{ delta: number }[]>(`credit_ledger?device_id=eq.${device}&select=delta&order=id.asc&limit=1000&offset=${off}`); sum += p.reduce((a, x) => a + Number(x.delta), 0); if (p.length < 1000) break; }
  return sum;
}
/** Premium aktiv bis (ISO) oder null. Abgelaufene Zeiträume zählen nicht (automatischer Ablauf); angehängte Zeiträume verlängern die Kette. */
export async function premiumUntil(device: string, now = Date.now()): Promise<string | null> {
  const all = await rest<{ starts_at: string; ends_at: string }[]>(`entitlements?device_id=eq.${device}&kind=eq.premium&ends_at=gt.${new Date(now).toISOString()}&select=starts_at,ends_at&order=starts_at.asc&limit=100`).catch(() => []);
  return chainEnd(all, now);
}
/** Ende der zusammenhängenden Kette ab jetzt (Lücken über eine Sekunde beenden die Kette). */
export function chainEnd(all: { starts_at: string; ends_at: string }[], now: number): string | null {
  let end = now, active = false;
  for (const e of [...all].sort((a, b) => a.starts_at.localeCompare(b.starts_at))) if (Date.parse(e.starts_at) <= end + 1000 && Date.parse(e.ends_at) > now) { end = Math.max(end, Date.parse(e.ends_at)); active = true; }
  return active && end > now ? new Date(end).toISOString() : null;
}
