import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, deviceByToken, active } from "@/lib/auth";
// Alles außer der Zugangsseite braucht ein freigegebenes Gerät. Antwort wird 30 s gemerkt, Sperren wirken also nach spätestens 30 s.
const cache = new Map<string, { ok: boolean; t: number }>();
export async function middleware(req: NextRequest) {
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
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|zugang|api/zugang|api/settle|api/snapshot|api/telegram$|api/erinnerung|manifest.webmanifest|.*\\.(?:png|jpg|svg|ico|webp)$).*)"] };
