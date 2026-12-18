import { cookies } from "next/headers";
import { rest } from "@/lib/db";
import { COOKIE, deviceByToken } from "@/lib/auth";
export const dynamic = "force-dynamic";
const next: Record<string, string> = { freigeben: "freigegeben", ablehnen: "abgelehnt", sperren: "gesperrt" };
export async function POST(req: Request) {
  const me = await deviceByToken((await cookies()).get(COOKIE)?.value).catch(() => null);
  if (!me || me.status !== "freigegeben" || !me.is_admin) return Response.json({ text: "Nur für Admins." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const status = next[String(b.action)];
  if (!status || !/^[0-9a-f-]{36}$/.test(String(b.id))) return Response.json({ text: "Ungültig." }, { status: 400 });
  if (b.id === me.id) return Response.json({ text: "Das eigene Gerät kannst du nicht ändern." }, { status: 400 });
  await rest(`devices?id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ status, decided_at: new Date().toISOString() }) });
  return Response.json({ ok: true });
}
