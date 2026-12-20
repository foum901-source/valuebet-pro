// Fremde Webseiten (V6.1): Die App öffnet eine externe Adresse nur nach ausdrücklicher Bestätigung. Reine Funktionen, damit die Regel testbar ist.
export type ExtTarget = { url: string; host: string; name: string };
const clean = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
/** Prüft das Ziel eines externen Verweises. Erlaubt ist nur https ohne Zugangsdaten in der Adresse. Alles andere ergibt null, dann öffnet sich nichts.
 *  host ist der Rechnername, wie er im Dialog steht (ohne "www."), damit sichtbar ist, wohin es wirklich geht. */
export function extTarget(url: unknown, name?: unknown): ExtTarget | null {
  if (typeof url !== "string" || url.length > 2000) return null;
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password || !u.hostname.includes(".")) return null;
  return { url: u.toString(), host: u.hostname.replace(/^www\./, ""), name: clean(name, 60) };
}
