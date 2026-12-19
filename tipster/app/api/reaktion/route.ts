import { who } from "@/lib/community";
import { rest } from "@/lib/db";
import { isFixtureId } from "@/lib/votes";
export const dynamic = "force-dynamic";
const KEYS = ["fire", "shock", "laugh", "sad", "clap"];
export async function GET(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const f = new URL(req.url).searchParams.get("f");
  if (!isFixtureId(f)) return Response.json({ text: "Ungültiges Spiel." }, { status: 400 });
  try {
    const rows = await rest<{ emoji: string; device_id: string }[]>(`reactions?fixture_id=eq.${encodeURIComponent(f)}&select=emoji,device_id&limit=2000`);
    return Response.json({ aktiv: true, counts: Object.fromEntries(KEYS.map((k) => [k, rows.filter((r) => r.emoji === k).length])), mine: rows.find((r) => r.device_id === d.id)?.emoji ?? null });
  } catch { return Response.json({ aktiv: false }); }
}
/** Eine Reaktion pro Gerät und Spiel. Gleiche Reaktion nochmal = entfernen. */
export async function POST(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!isFixtureId(b.f) || !KEYS.includes(b.emoji)) return Response.json({ text: "Ungültig." }, { status: 400 });
  try {
    const q = `reactions?fixture_id=eq.${encodeURIComponent(b.f)}&device_id=eq.${d.id}`, ex = await rest<{ emoji: string }[]>(`${q}&select=emoji&limit=1`);
    if (ex[0]?.emoji === b.emoji) await rest(q, { method: "DELETE", prefer: "return=minimal" });
    else await rest("reactions?on_conflict=fixture_id,device_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ fixture_id: b.f, device_id: d.id, emoji: b.emoji }) });
    return Response.json({ ok: true });
  } catch { return Response.json({ text: "Reaktionen sind gerade nicht verfügbar." }, { status: 503 }); }
}
