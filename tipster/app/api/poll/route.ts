import { cookies } from "next/headers";
import { COOKIE, deviceByToken, active } from "@/lib/auth";
import { rest } from "@/lib/db";
import { validatePoll, tallyPoll } from "@/lib/polls";
export const dynamic = "force-dynamic";
type Poll = { id: string; question: string; options: string[]; is_open: boolean };
const who = async () => { const d = await deviceByToken((await cookies()).get(COOKIE)?.value ?? "").catch(() => null); return d && active(d) ? d : null; };
const UUID = /^[0-9a-f-]{36}$/i;
/** Aktuelle offene Host-Frage. Ergebnis sieht man erst nach der eigenen Stimme (oder wenn die Frage geschlossen ist). */
export async function GET() {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  try {
    const p = (await rest<Poll[]>("polls?created_by=is.null&select=id,question,options,is_open&order=created_at.desc&limit=1"))[0];
    if (!p) return Response.json({ aktiv: true, frage: null });
    const rows = await rest<{ option_idx: number; device_id: string }[]>(`poll_votes?poll_id=eq.${p.id}&select=option_idx,device_id&limit=1000`);
    const t = tallyPoll(p.options.length, rows.map((r) => ({ option_idx: r.option_idx, mine: r.device_id === d.id })));
    const show = t.mine !== null || !p.is_open;
    return Response.json({ aktiv: true, frage: { id: p.id, question: p.question, options: p.options, offen: p.is_open, mine: t.mine, ...(show ? { counts: t.counts, n: t.n } : {}) } });
  } catch { return Response.json({ aktiv: false }); }
}
export async function POST(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  try {
    if (b.action === "create" || b.action === "close") {
      if (!d.is_admin) return Response.json({ text: "Nur für den Host." }, { status: 403 });
      if (b.action === "create") {
        const v = validatePoll(b.question, b.options); if (!v.ok) return Response.json({ text: v.error }, { status: 400 });
        await rest("polls?is_open=eq.true&created_by=is.null", { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ is_open: false }) }); // es gibt immer nur eine offene Frage
        await rest("polls", { method: "POST", prefer: "return=minimal", body: JSON.stringify(v.value) });
      } else {
        if (!UUID.test(String(b.poll))) return Response.json({ text: "Ungültige Frage." }, { status: 400 });
        await rest(`polls?id=eq.${b.poll}&created_by=is.null`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ is_open: false }) });
      }
      return Response.json({ ok: true });
    }
    if (!UUID.test(String(b.poll)) || !Number.isInteger(b.option)) return Response.json({ text: "Ungültige Stimme." }, { status: 400 });
    // Nur Host-Fragen (ohne Ersteller); Umfragen von Nutzern laufen über /api/umfrage mit Gruppen- und Zeitregeln.
    const p = (await rest<Poll[]>(`polls?id=eq.${b.poll}&created_by=is.null&select=id,options,is_open&limit=1`))[0];
    if (!p || !p.is_open || b.option < 0 || b.option >= p.options.length) return Response.json({ text: "Diese Frage ist geschlossen." }, { status: 409 });
    await rest("poll_votes?on_conflict=poll_id,device_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ poll_id: p.id, device_id: d.id, option_idx: b.option }) });
    return Response.json({ ok: true });
  } catch { return Response.json({ text: "Das hat nicht geklappt, bitte später erneut." }, { status: 503 }); }
}
