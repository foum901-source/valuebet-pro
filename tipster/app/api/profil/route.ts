import { who } from "@/lib/community";
import { rest } from "@/lib/db";
import { validNick } from "@/lib/moderation";
export const dynamic = "force-dynamic";
export async function GET() {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  try { const r = await rest<{ nick: string }[]>(`profiles?device_id=eq.${d.id}&select=nick&limit=1`); return Response.json({ aktiv: true, nick: r[0]?.nick ?? null, admin: d.is_admin }); } catch { return Response.json({ aktiv: false }); }
}
export async function POST(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const b = await req.json().catch(() => ({})), nick = typeof b.nick === "string" ? b.nick.trim() : "";
  if (!validNick(nick)) return Response.json({ text: "Name: 2 bis 20 Zeichen, Buchstaben, Zahlen, Leerzeichen, _ oder -. Reservierte Namen wie Admin oder Host und Beleidigungen sind nicht erlaubt." }, { status: 400 });
  try {
    const taken = await rest<{ device_id: string }[]>(`profiles?nick=ilike.${encodeURIComponent(nick.replace(/[%*]/g, "").replace(/_/g, "\\_"))}&select=device_id&limit=1`);
    if (taken[0] && taken[0].device_id !== d.id) return Response.json({ text: "Dieser Name ist schon vergeben." }, { status: 409 });
    await rest("profiles?on_conflict=device_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ device_id: d.id, nick }) });
    return Response.json({ ok: true, nick });
  } catch (e) { if (/HTTP 409/.test((e as Error).message)) return Response.json({ text: "Dieser Name ist schon vergeben." }, { status: 409 }); return Response.json({ text: "Profil ist gerade nicht verfügbar." }, { status: 503 }); }
}
