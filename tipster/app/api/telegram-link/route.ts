import { who } from "@/lib/community";
import { rest } from "@/lib/db";
import { makeCode } from "@/lib/remind";
import { tgBot } from "@/lib/tg";
export const dynamic = "force-dynamic";
export async function GET() {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  try { const l = await rest<unknown[]>(`tg_links?device_id=eq.${d.id}&select=device_id&limit=1`); return Response.json({ aktiv: true, verknuepft: l.length > 0, bot: tgBot() }); } catch { return Response.json({ aktiv: false }); }
}
/** Erzeugt einen 15 Minuten gültigen Code. Der Nutzer schickt "/link CODE" an den Bot, dann ist dieses Gerät verknüpft. */
export async function POST(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  try {
    if (b.off) { await rest(`tg_links?device_id=eq.${d.id}`, { method: "DELETE", prefer: "return=minimal" }); return Response.json({ ok: true }); }
    await rest(`tg_link_codes?device_id=eq.${d.id}`, { method: "DELETE", prefer: "return=minimal" });
    const code = makeCode();
    await rest("tg_link_codes", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ code, device_id: d.id, expires_at: new Date(Date.now() + 15 * 60000).toISOString() }) });
    return Response.json({ ok: true, code, bot: tgBot(), gueltig_minuten: 15 });
  } catch { return Response.json({ text: "Verknüpfung ist gerade nicht verfügbar." }, { status: 503 }); }
}
