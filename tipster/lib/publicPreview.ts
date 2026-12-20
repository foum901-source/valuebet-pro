/** Öffentliche Vorschau: nur lesende Seiten ohne Personenbezug. Alles andere (Tippspiel, Kommentare, Chat, Telegram, Admin, Profil) bleibt hinter der Gerätefreigabe. */
export const PUBLIC_PAGES = ["/", "/ligen", "/team", "/spiel", "/premium", "/live", "/meine-tipps", "/entdecken", "/funktionen", "/profil", "/rechtliches", "/news", "/nachrichten", "/bilanz", "/analysen", "/community", "/demo"];
/** Unterseiten öffentlicher Bereiche, die trotzdem ein freigegebenes Gerät brauchen (Werkzeuge mit Modellquoten und Scheinen). */
export const PRIVATE_UNDER = ["/analysen/werkzeuge"];
export const PUBLIC_API = ["/api/live", "/api/health"];
export const previewOn = (v: string | undefined) => v === "1";
export function isPublicPath(rawPath: string, method: string): boolean {
  if (method !== "GET" && method !== "HEAD") return false;
  // Geprüft wird der dekodierte Pfad. Nicht dekodierbare, doppelt kodierte oder verdrehte Pfade (Punkte, Rückstriche, doppelte Schrägstriche) sind nie öffentlich.
  let path: string;
  try { path = decodeURIComponent(rawPath); } catch { return false; }
  if (/%[0-9a-f]{2}/i.test(path) || path.includes("\\") || path.includes("//") || /(^|\/)\.\.?(\/|$)/.test(path)) return false;
  const hit = (list: string[], p0: string) => list.some((p) => p0 === p || (p !== "/" && p0.startsWith(p + "/")));
  // Gesperrte Unterseiten zählen unabhängig von Groß- und Kleinschreibung.
  if (hit(PRIVATE_UNDER, path.toLowerCase())) return false;
  return hit(PUBLIC_PAGES, path) || hit(PUBLIC_API, path);
}
