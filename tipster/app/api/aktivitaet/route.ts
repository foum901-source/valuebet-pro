// Aktivitätszentrum (soziale Benachrichtigungen, getrennt von der Event-Glocke): Liste, ungelesen, als gelesen markieren, Wünsche.
import { rest } from "@/lib/db";
import { me, json, fail, profilesOf } from "@/lib/social/core";
export const dynamic = "force-dynamic";
type N = { id: number; kind: string; actor_id: string | null; target_type: string; target_id: string; count: number; read_at: string | null; created_at: string; updated_at: string };
export async function GET(req: Request) {
  const m = await me().catch(() => undefined);
  if (m === undefined) return json({ aktiv: false });
  if (!m) return fail("Kein Zugang.", 401);
  try {
    if (new URL(req.url).searchParams.get("zahl") === "1") {
      const n = await rest<unknown[]>(`notifications?device_id=eq.${m.d.id}&read_at=is.null&select=id&limit=100`);
      return json({ aktiv: true, ungelesen: n.length });
    }
    const rows = await rest<N[]>(`notifications?device_id=eq.${m.d.id}&select=id,kind,actor_id,target_type,target_id,count,read_at,created_at,updated_at&order=updated_at.desc&limit=80`);
    const pm = await profilesOf(rows.map((r) => r.actor_id).filter((x): x is string => !!x));
    return json({ aktiv: true, wuensche: m.p?.notify ?? {}, items: rows.map((r) => ({ id: r.id, kind: r.kind, von: r.actor_id ? pm.get(r.actor_id)?.nick ?? null : null, avatar: r.actor_id ? pm.get(r.actor_id)?.avatar ?? null : null, ziel: { typ: r.target_type, id: r.target_id }, anzahl: r.count, gelesen: !!r.read_at, at: r.updated_at })) });
  } catch { return json({ aktiv: false }); }
}
export async function POST(req: Request) {
  const m = await me().catch(() => undefined);
  if (m === undefined) return fail("Gerade nicht verfügbar.", 503);
  if (!m) return fail("Kein Zugang.", 401);
  const b = await req.json().catch(() => ({}));
  try {
    const now = new Date().toISOString();
    if (b.a === "read_all") await rest(`notifications?device_id=eq.${m.d.id}&read_at=is.null`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ read_at: now }) });
    else if (b.a === "read" && Number.isInteger(b.id)) await rest(`notifications?device_id=eq.${m.d.id}&id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ read_at: now }) });
    else return fail("Unbekannte Aktion.", 400);
    return json({ ok: true });
  } catch { return fail("Gerade nicht verfügbar.", 503); }
}
