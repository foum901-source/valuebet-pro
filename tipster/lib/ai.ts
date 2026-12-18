// OpenAI-Anbindung. Die KI bekommt nur echte Daten aus der App und darf nichts erfinden.
export const aiReady = () => !!process.env.OPENAI_API_KEY;
export async function ask(system: string, user: string): Promise<string> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) throw new Error("OPENAI_API_KEY fehlt");
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, cache: "no-store", signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ model: process.env.OPENAI_MODEL ?? "gpt-4o-mini", temperature: 0.3, max_tokens: 500, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
  });
  if (!r.ok) throw new Error(`OpenAI HTTP ${r.status}`);
  const j = await r.json();
  return String(j.choices?.[0]?.message?.content ?? "").trim() || "Keine Antwort erhalten.";
}
export const SYSTEM = `Du bist der Analyse-Assistent der privaten App "Tipster" für vier Nutzer. Antworte auf Deutsch, kurz und klar (höchstens 8 Sätze).
Strenge Regeln: Nutze ausschließlich die Daten im Abschnitt DATEN. Erfinde keine Quoten, Ergebnisse, Verletzungen oder Aufstellungen. Fehlt etwas, sage "Dazu habe ich keine Daten".
Die Wahrscheinlichkeiten kommen aus einem einfachen Tormodell (Poisson), das keine Verletzungen und keine Aufstellungen kennt. Kleine Vorteile sind oft Modellfehler. Gib nie Garantien und sage nie, eine Wette sei sicher. Erinnere bei Einsatzfragen an verantwortungsvolles Spielen. Die App nimmt keine Wetten an.`;
