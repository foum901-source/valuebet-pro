import { cookies } from "next/headers";
import { rest } from "@/lib/db";
import { COOKIE, deviceByToken, active } from "@/lib/auth";
export const dynamic = "force-dynamic";
const next: Record<string, string> = { freigeben: "freigegeben", ablehnen: "abgelehnt", sperren: "gesperrt" };
export async function POST(req: Request) {
  const me = await deviceByToken((await cookies()).get(COOKIE)?.value).catch(() => null);
  if (!active(me) || !me!.is_admin) return Response.json({ text: "Nur für Admins." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const status = next[String(b.action)];
  if (!status || !/^[0-9a-f-]{36}$/.test(String(b.id))) return Response.json({ text: "Ungültig." }, { status: 400 });
  if (b.id === me!.id) return Response.json({ text: "Das eigene Gerät kannst du nicht ändern." }, { status: 400 });
  const days = Number(b.days);
  if (status === "freigegeben" && !(days === 0 || (Number.isInteger(days) && days > 0 && days <= 3650))) return Response.json({ text: "Bitte eine Dauer wählen." }, { status: 400 });
  const valid_until = status === "freigegeben" ? (days === 0 ? null : new Date(Date.now() + days * 86400e3).toISOString()) : undefined;
  await rest(`devices?id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ status, decided_at: new Date().toISOString(), ...(status === "freigegeben" ? { valid_until } : {}) }) });
  return Response.json({ ok: true });
}
