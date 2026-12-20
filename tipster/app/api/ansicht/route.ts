import { cookies } from "next/headers";
import { COOKIE, deviceByToken, active } from "@/lib/auth";
import { VIEW_COOKIE, parseView } from "@/lib/viewplan";
export const dynamic = "force-dynamic";
const isHost = async () => { try { const d = await deviceByToken((await cookies()).get(COOKIE)?.value); return !!d && active(d) && d.is_admin; } catch { return false; } };
/** Nur für freigegebene Host-Geräte: dieselbe App als Free oder Premium ansehen. Für alle anderen wirkungslos. */
export async function GET() { return Response.json({ view: (await isHost()) ? parseView((await cookies()).get(VIEW_COOKIE)?.value) : null }); }
export async function POST(req: Request) {
  if (!(await isHost())) return Response.json({ text: "Nur für Host-Geräte." }, { status: 403 });
  const j = await req.json().catch(() => ({})), v = parseView((j as { view?: unknown }).view);
  (await cookies()).set(VIEW_COOKIE, v, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax", secure: true, httpOnly: true });
  return Response.json({ view: v });
}
