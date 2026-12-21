import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, deviceByToken, active } from "@/lib/auth";
import { isPublicPath, previewOn } from "@/lib/publicPreview";
// Alles außer der Zugangsseite braucht ein freigegebenes Gerät. Antwort wird 30 s gemerkt, Sperren wirken also nach spätestens 30 s.
const cache = new Map<string, { ok: boolean; t: number }>();
export async function middleware(req: NextRequest) {
  // Nur wenn der Besitzer PUBLIC_PREVIEW=1 in Vercel setzt. Standard: aus, dann ändert sich nichts.
  if (previewOn(process.env.PUBLIC_PREVIEW) && isPublicPath(req.nextUrl.pathname, req.method)) return NextResponse.next();
  const token = req.cookies.get(COOKIE)?.value ?? "";
  const hit = cache.get(token);
  let ok = hit && Date.now() - hit.t < 30000 ? hit.ok : undefined;
  if (ok === undefined) {
    try { ok = active(await deviceByToken(token)); } catch { ok = false; }
    cache.set(token, { ok, t: Date.now() });
    if (cache.size > 500) cache.clear();
  }
  if (ok) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) return NextResponse.json({ text: "Kein Zugang. Bitte zuerst auf der Seite Zugang anfragen." }, { status: 401 });
  return NextResponse.redirect(new URL("/zugang", req.url));
}
export const config = { matcher: ["/((?!_next/static/|_next/image|favicon\\.ico$|icon-(?:192|512)\\.png$|apple-icon\\.png$|manifest\\.webmanifest$|zugang(?:$|/)|api/zugang(?:$|/)|api/settle$|api/snapshot$|api/telegram$|api/erinnerung$).*)"] };
