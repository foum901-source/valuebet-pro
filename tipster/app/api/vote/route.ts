import { cookies } from "next/headers";
import { COOKIE, deviceByToken, active } from "@/lib/auth";
import { rest } from "@/lib/db";
import { getToday } from "@/lib/data";
import { isPick, isFixtureId, tally, votingOpen, type VoteRow } from "@/lib/votes";
export const dynamic = "force-dynamic";
const who = async () => { const d = await deviceByToken((await cookies()).get(COOKIE)?.value ?? "").catch(() => null); return d && active(d) ? d : null; };
// Stimmen sieht man erst nach der eigenen Abstimmung oder nach dem Anstoss (kein Herdeneffekt).
export async function GET(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const f = new URL(req.url).searchParams.get("f");
  if (!isFixtureId(f)) return Response.json({ text: "Ungültiges Spiel." }, { status: 400 });
  try {
    const rows = await rest<{ pick: string; is_host: boolean; device_id: string }[]>(`votes?fixture_id=eq.${encodeURIComponent(f)}&select=pick,is_host,device_id&limit=500`);
    const t = tally(rows.map((r) => ({ pick: r.pick, is_host: r.is_host, mine: r.device_id === d.id })));
    const m = (await getToday().catch(() => null))?.matches.find((x) => x.id === f);
    const open = m ? votingOpen(m.state, m.kickoff) : false;
    const show = !!t.mine || !open;
    return Response.json({ aktiv: true, offen: open, mine: t.mine, ...(show ? { H: t.H, D: t.D, A: t.A, n: t.n, host: t.host } : {}) });
  } catch { return Response.json({ aktiv: false }); } // Tabelle noch nicht angelegt oder Datenbank nicht erreichbar
}
export async function POST(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!isFixtureId(b.f) || !isPick(b.pick)) return Response.json({ text: "Ungültige Stimme." }, { status: 400 });
  const m = (await getToday().catch(() => null))?.matches.find((x) => x.id === b.f);
  if (!m || !votingOpen(m.state, m.kickoff)) return Response.json({ text: "Abstimmung ist geschlossen (Spiel läuft oder unbekannt)." }, { status: 409 });
  try {
    await rest("votes?on_conflict=device_id,fixture_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ device_id: d.id, fixture_id: b.f, pick: b.pick, is_host: d.is_admin }) });
    return Response.json({ ok: true });
  } catch { return Response.json({ text: "Abstimmung ist noch nicht aktiv." }, { status: 503 }); }
}
