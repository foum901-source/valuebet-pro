import { ask, SYSTEM, aiReady } from "@/lib/ai";
import { loadCalibration, openTips, recentSettled, dbReady, rest } from "@/lib/db";
export const dynamic = "force-dynamic";
const pc = (x: number) => `${(x * 100).toFixed(0)} %`;
const DAILY_LIMIT = 60; // Schutz vor Missbrauch: höchstens 60 Fragen pro Tag für alle zusammen (schützt dein OpenAI-Guthaben)
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const msg = String(b.message ?? "").trim().slice(0, 500);
  if (!msg) return Response.json({ text: "Bitte eine Frage oder einen Befehl eingeben, zum Beispiel /tipps." });
  if (!aiReady()) return Response.json({ text: "Die KI ist noch nicht verbunden: In Vercel fehlt OPENAI_API_KEY." }, { status: 503 });
  if (!dbReady()) return Response.json({ text: "Der Speicher ist noch nicht verbunden: In Vercel fehlt SUPABASE_SECRET_KEY." }, { status: 503 });
  try {
    const day = new Date(); day.setUTCHours(0, 0, 0, 0);
    const used = await rest<{ id: string }[]>(`chat_log?select=id&created_at=gte.${day.toISOString()}&limit=${DAILY_LIMIT + 1}`);
    if (used.length >= DAILY_LIMIT) return Response.json({ text: `Das Tageslimit von ${DAILY_LIMIT} Fragen ist erreicht. Morgen geht es weiter.` }, { status: 429 });
    await rest("chat_log", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ message: msg }) });
    const [tips, cal, hist] = await Promise.all([openTips(8), loadCalibration(), recentSettled(10)]);
    const daten = [
      "OFFENE TIPPS (Modell gegen Stake-Quote):", ...tips.map((t) => `- ${t.home} – ${t.away} (${t.kickoff.slice(0, 16).replace("T", " ")} UTC) ${t.market}: ${t.selection}, Quote ${t.odds}, Modell ${pc(t.model_prob)}, Value ${((t.ev ?? 0) * 100).toFixed(1)} %`), tips.length ? "" : "(keine offenen Tipps gespeichert)",
      "BILANZ NACH MARKT (n = ausgewertete Tipps, erwartet = Modellschnitt, tatsächlich = Trefferquote, Gewinn in Einsätzen):", ...cal.filter((c) => c.n > 0).map((c) => `- ${c.market} ${c.league}: n=${c.n}, erwartet ${pc(c.erwartet ?? 0)}, tatsächlich ${pc(c.tatsaechlich ?? 0)}, Gewinn ${c.einheiten_gewinn.toFixed(1)}`), cal.some((c) => c.n > 0) ? "" : "(noch keine ausgewerteten Tipps, die App lernt erst nach den ersten Ergebnissen)",
      "LETZTE ERGEBNISSE:", ...hist.map((t) => `- ${t.home} ${t.result_home}:${t.result_away} ${t.away}, ${t.market} ${t.selection} -> ${t.status}`),
    ].join("\n");
    const [cmd, ...words] = msg.split(/\s+/); const arg = words.join(" ");
    const task = cmd === "/tipps" ? "Nenne die besten offenen Tipps in einer kurzen Liste und je einem Satz zum Risiko."
      : cmd === "/bilanz" ? "Fasse die Bilanz zusammen und sage ehrlich, wie belastbar sie bei so wenigen Daten ist."
      : cmd === "/risiko" ? "Erkläre die wichtigsten Risiken dieser Tipps und was das Modell nicht weiß. Sage, was die Bilanz über Überschätzung zeigt."
      : cmd === "/warum" ? `Erkläre, warum das Modell bei diesem Thema so rechnet: ${arg || "(nichts angegeben, bitte um ein Spiel oder Team)"}`
      : cmd === "/hilfe" ? "Erkläre kurz diese Befehle: /tipps, /bilanz, /risiko, /warum <Team>, /hilfe, und dass man auch frei Fragen stellen kann."
      : `Beantworte diese Frage des Nutzers: ${msg}`;
    return Response.json({ text: await ask(SYSTEM, `DATEN:\n${daten}\n\nAUFGABE: ${task}`) });
  } catch (e) { return Response.json({ text: `Fehler: ${(e as Error).message}` }, { status: 500 }); }
}
