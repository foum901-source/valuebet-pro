import { who } from "@/lib/community";
import { rest } from "@/lib/db";
import { loadScored } from "@/lib/ranking";
import { REWARDS, canRedeem, creditsForScored } from "@/lib/plan";
export const dynamic = "force-dynamic";
async function balance(id: string) {
  const { scored } = await loadScored();
  const earned = scored.filter((s) => s.tip.device_id === id).reduce((a, s) => a + creditsForScored(s), 0);
  const red = await rest<{ cost: number }[]>(`redemptions?device_id=eq.${id}&select=cost&limit=1000`);
  const spent = red.reduce((a, r) => a + r.cost, 0);
  return { earned, spent, balance: earned - spent };
}
/** Credits: nur verdient (richtige Tipps), nie kaufbar, keine Auszahlung, kein Geldwert. Einlösen gegen App-Funktionen. */
export async function GET() {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  try { return Response.json({ aktiv: true, ...(await balance(d.id)), rewards: REWARDS, hinweis: "Einlösungen werden gespeichert. Die Funktionen dahinter (Boost, Rahmen, Premium-Monat) sind noch nicht freigeschaltet." }); } catch { return Response.json({ aktiv: false }); }
}
export async function POST(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const b = await req.json().catch(() => ({})), r = REWARDS.find((x) => x.id === b.id);
  if (!r) return Response.json({ text: "Unbekannte Belohnung." }, { status: 400 });
  try {
    const bal = await balance(d.id);
    if (!canRedeem(bal.balance, r)) return Response.json({ text: `Dafür brauchst du ${r.cost} Credits, du hast ${bal.balance}.` }, { status: 409 });
    await rest("redemptions", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ device_id: d.id, reward_id: r.id, cost: r.cost }) });
    // Gegenprüfung gegen gleichzeitige Doppel-Einlösung: ins Minus gerutscht -> letzte Einlösung zurücknehmen.
    const after = await balance(d.id);
    if (after.balance < 0) { const last = await rest<{ id: number }[]>(`redemptions?device_id=eq.${d.id}&select=id&order=id.desc&limit=1`); if (last[0]) await rest(`redemptions?id=eq.${last[0].id}`, { method: "DELETE", prefer: "return=minimal" }); return Response.json({ text: "Nicht genug Credits." }, { status: 409 }); }
    return Response.json({ ok: true, balance: after.balance });
  } catch { return Response.json({ text: "Credits sind gerade nicht verfügbar." }, { status: 503 }); }
}
