import { cookies, headers } from "next/headers";
import { rest } from "@/lib/db";
import { COOKIE, hash, newToken } from "@/lib/auth";
import { logError } from "@/lib/errors";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const name = String(b.name ?? "").trim().slice(0, 40);
  if (!name) return Response.json({ text: "Bitte einen Namen eingeben." }, { status: 400 });
  try {
    const wartend = await rest<{ id: string }[]>("devices?status=eq.wartet&select=id&limit=21");
    if (wartend.length > 20) return Response.json({ text: "Zu viele offene Anfragen. Bitte später noch einmal versuchen." }, { status: 429 });
    const token = newToken();
    await rest("devices", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ name, token_hash: await hash(token), user_agent: ((await headers()).get("user-agent") ?? "").slice(0, 200) }) });
    (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 31536000, path: "/" });
    return Response.json({ ok: true });
  } catch (e) { logError("zugang", e); return Response.json({ text: "Die Anfrage konnte gerade nicht gespeichert werden. Bitte gleich noch einmal versuchen." }, { status: 500 }); }
}
