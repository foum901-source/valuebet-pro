/** Öffentliche Vorschau: nur lesende Seiten ohne Personenbezug. Alles andere (Tippspiel, Kommentare, Chat, Telegram, Admin, Profil) bleibt hinter der Gerätefreigabe. */
export const PUBLIC_PAGES = ["/", "/ligen", "/team", "/spiel", "/premium", "/live", "/meine-tipps", "/entdecken", "/funktionen", "/profil", "/rechtliches", "/news", "/nachrichten", "/bilanz", "/analysen", "/community", "/demo"];
/** Unterseiten öffentlicher Bereiche, die trotzdem ein freigegebenes Gerät brauchen (Werkzeuge mit Modellquoten und Scheinen). */
export const PRIVATE_UNDER = ["/analysen/werkzeuge"];
export const PUBLIC_API = ["/api/live", "/api/health"];
export const previewOn = (v: string | undefined) => v === "1";
/** Derselbe Text wie der matcher in middleware.ts. Next.js verlangt den matcher dort als festen Text, deshalb steht er zweimal da; ein Test hält den Text gleich.
 *  Wie Next.js ihn auslegt, prüft kein Test im Code, sondern die Ablaufprüfung gegen den laufenden Server (tools/e2e/flow.cjs: nie großzügiger als der Server). */
export const GATE_MATCHER = "/((?!_next/static/|_next/image|favicon\\.ico$|icon-(?:192|512)\\.png$|apple-icon\\.png$|manifest\\.webmanifest$|zugang(?:$|/)|api/zugang(?:$|/)|api/settle$|api/snapshot$|api/telegram$|api/erinnerung$).*)";
const GATE_RE = new RegExp(`^${GATE_MATCHER}$`, "i");
/** true, wenn die Zugangsprüfung für diesen Pfad gelaufen ist. Auf allen anderen Pfaden (Zugangsseite, Icons, alles mit Bild-Endung) hat niemand die Freigabe geprüft:
 *  Dort zeigt die App weder Navigation noch Dialoge. Groß- und Kleinschreibung zählt hier nicht, im Zweifel gilt ein Pfad als ungeprüft. */
export const gateRuns = (path: string) => GATE_RE.test(path);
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
