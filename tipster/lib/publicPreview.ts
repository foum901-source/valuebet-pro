/** Öffentliche Vorschau: nur lesende Seiten ohne Personenbezug. Alles andere (Tippspiel, Kommentare, Chat, Telegram, Admin, Profil) bleibt hinter der Gerätefreigabe. */
export const PUBLIC_PAGES = ["/", "/ligen", "/spiel", "/scheine", "/premium", "/live", "/meine-tipps", "/entdecken", "/funktionen", "/profil", "/rechtliches", "/news", "/nachrichten", "/bilanz"];
export const PUBLIC_API = ["/api/live", "/api/health"];
export const previewOn = (v: string | undefined) => v === "1";
export function isPublicPath(path: string, method: string): boolean {
  if (method !== "GET" && method !== "HEAD") return false;
  const hit = (list: string[]) => list.some((p) => path === p || (p !== "/" && path.startsWith(p + "/")));
  return hit(PUBLIC_PAGES) || hit(PUBLIC_API);
}
