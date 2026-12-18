import { cookies } from "next/headers";
import { COOKIE, deviceByToken } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function GET() {
  try { const d = await deviceByToken((await cookies()).get(COOKIE)?.value); return Response.json({ status: d?.status ?? "keine" }); }
  catch (e) { return Response.json({ status: "fehler", text: (e as Error).message }); }
}
