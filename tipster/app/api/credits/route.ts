import { who } from "@/lib/community";
import { rest } from "@/lib/db";
import { loadScored } from "@/lib/ranking";
import { creditsForScored } from "@/lib/plan";
export const dynamic = "force-dynamic";
const hinweis = "Der Shop ist in Vorbereitung. Aktuell kannst du keine Credits einlösen.";
async function balance(id: string) {
  const { scored } = await loadScored();
  const earned = scored.filter((s) => s.tip.device_id === id).reduce((a, s) => a + creditsForScored(s), 0);
  const red = await rest<{ cost: number }[]>(`redemptions?device_id=eq.${id}&select=cost&limit=1000`);
  const spent = red.reduce((a, r) => a + r.cost, 0);
  return { earned, spent, balance: earned - spent };
}
/** Nur die bestehende Übersicht anzeigen, solange die Prämien nicht ausgeliefert werden können. */
export async function GET() {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  try { return Response.json({ aktiv: true, ...(await balance(d.id)), rewards: [], hinweis }); }
  catch { return Response.json({ aktiv: false }); }
}
/** Auch ältere Clients dürfen keine Abbuchung ohne Gegenleistung auslösen. */
export async function POST() {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  return Response.json({ text: hinweis }, { status: 409 });
}
