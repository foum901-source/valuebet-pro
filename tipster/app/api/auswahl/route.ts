import { cookies } from "next/headers";
import { SPORTS_COOKIE, parseMine, serializeMine } from "@/lib/prefs";
export const dynamic = "force-dynamic";
/** Speichert die persönliche Sportauswahl als Cookie, den der Server setzt. So bleibt sie auch dort ein Jahr erhalten, wo der Browser selbst gesetzte Cookies nach wenigen Tagen verwirft (Safari).
 *  In der Datenbank steht nichts davon. Angenommen wird nur die feste Form aus bekannten Sportarten, und nur von der eigenen Seite. Erreichbar ist die Schnittstelle wie alle anderen nur für freigegebene Geräte. */
export async function POST(req: Request) {
  // Browser senden bei jedem POST die Herkunft mit. Fehlt sie oder gehört sie zu einer anderen Seite, wird nichts gesetzt.
  // Verglichen wird mit dem Rechnernamen der Anfrage (auch dem von einem vorgeschalteten Server durchgereichten). Eine fremde Seite kann im Browser keinen der beiden setzen.
  const origin = req.headers.get("origin"), hosts = [req.headers.get("host"), req.headers.get("x-forwarded-host")].filter(Boolean);
  let same = false;
  try { same = !!origin && hosts.includes(new URL(origin).host); } catch { /* unlesbare Herkunft gilt als fremd */ }
  if (!same) return Response.json({ text: "Nicht erlaubt." }, { status: 403 });
  const j = await req.json().catch(() => null), v = (j as { v?: unknown } | null)?.v;
  if (typeof v !== "string" || !v || v.length > 120) return Response.json({ text: "Ungültige Auswahl." }, { status: 400 });
  const value = serializeMine(parseMine(v).mine);
  (await cookies()).set(SPORTS_COOKIE, value, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true, httpOnly: false });
  return Response.json({ v: value });
}
