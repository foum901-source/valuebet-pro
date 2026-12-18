import { cookies } from "next/headers";
import { COOKIE, deviceByToken, active } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const d = await deviceByToken((await cookies()).get(COOKIE)?.value);
    if (!d) return Response.json({ status: "keine" });
    if (d.status === "freigegeben" && !active(d)) return Response.json({ status: "abgelaufen" });
    return Response.json({ status: d.status, admin: active(d) && d.is_admin, bis: d.valid_until });
  } catch (e) { return Response.json({ status: "fehler", text: (e as Error).message }); }
}
