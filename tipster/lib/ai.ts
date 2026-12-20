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

export type Beleg = { url: string; title: string };
/** modus ist technisch gemessen: "web" = die Schnittstelle meldet einen ausgeführten Suchaufruf, "app" = kein Suchaufruf gemeldet, "app_fallback" = Websuche war nicht erreichbar.
 *  quelle und sicherheit bleiben die Selbstauskunft des Modells. belege sind die von der Schnittstelle gelieferten Fundstellen (nur https). */
export type Antwort = { text: string; sicherheit: number | null; quelle: string; modus: "web" | "app" | "app_fallback"; belege: Beleg[] };
const clean = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
/** Liest Text, Suchaufrufe und Fundstellen aus einer Antwort der Responses-Schnittstelle. Unbekannte Formen ergeben leere Werte, nie einen Fehler. */
export function readWeb(j: unknown): { raw: string; searched: boolean; belege: Beleg[] } {
  const out = Array.isArray((j as { output?: unknown })?.output) ? ((j as { output: unknown[] }).output as any[]) : [];
  const parts = out.flatMap((o) => (Array.isArray(o?.content) ? o.content : [])).filter((c: any) => c?.type === "output_text");
  const seen = new Set<string>(), belege: Beleg[] = [];
  for (const a of parts.flatMap((c: any) => (Array.isArray(c?.annotations) ? c.annotations : []))) {
    if (a?.type !== "url_citation" || typeof a.url !== "string") continue;
    let u: URL; try { u = new URL(a.url); } catch { continue; }
    if (u.protocol !== "https:" || u.username || u.password) continue;
    u.searchParams.delete("utm_source"); const href = u.toString();
    if (seen.has(href) || belege.length >= 5) continue;
    seen.add(href); belege.push({ url: href, title: clean(a.title, 120) || u.hostname });
  }
  return { raw: parts.map((c: any) => String(c.text ?? "")).join("\n").trim(), searched: out.some((o) => o?.type === "web_search_call"), belege };
}
const WEB_SYSTEM = `Du bist der Analyse-Assistent der App "Tipster". Antworte auf Deutsch, klar und knapp (höchstens 10 Sätze).
Vorgehen: 1) Nutze zuerst die DATEN der App. 2) Reicht das nicht, recherchiere im Internet (aktuelle, seriöse Quellen) und gib die beste Antwort, die du finden kannst. 3) Erfinde nie Zahlen, Ergebnisse, Aufstellungen oder Quoten. Wenn du etwas nicht findest, sage das offen.
Gib nie Garantien, sage nie, eine Wette sei sicher, und gib keine Wettempfehlung oder Einsatzhöhe. Die App nimmt keine Wetten an.
Beende JEDE Antwort mit genau einer letzten Zeile im Format: SICHERHEIT: <Zahl 0-100> | QUELLE: <App-Daten oder Internet oder Keine>
Maßstab für die Zahl: 85-95 = direkt aus App-Daten oder mehreren übereinstimmenden Quellen, 60-80 = nur eine Quelle oder teils geschätzt, 30-55 = unsichere oder alte Informationen, unter 30 = kaum belastbar. Das ist deine ehrliche Einschätzung, keine gemessene Trefferquote.`;
function parse(raw: string): Pick<Antwort, "text" | "sicherheit" | "quelle"> {
  const m = raw.match(/SICHERHEIT:\s*(\d{1,3})\s*\|\s*QUELLE:\s*([^\n]+)\s*$/i);
  const text = (m ? raw.slice(0, m.index) : raw).trim();
  return { text: text || "Keine Antwort erhalten.", sicherheit: m ? Math.min(100, +m[1]) : null, quelle: m ? m[2].trim() : "" };
}
/** Antwort mit Internet-Recherche (OpenAI Websuche). Fällt auf eine Antwort nur aus App-Daten zurück, wenn die Websuche nicht klappt. */
export async function askWeb(daten: string, frage: string): Promise<Antwort> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) throw new Error("OPENAI_API_KEY fehlt");
  try {
    const r = await fetch("https://api.openai.com/v1/responses", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, cache: "no-store", signal: AbortSignal.timeout(50000),
      body: JSON.stringify({ model: process.env.OPENAI_WEB_MODEL ?? "gpt-4o-mini", tools: [{ type: "web_search_preview" }], instructions: WEB_SYSTEM, input: `DATEN:\n${daten}\n\nFRAGE: ${frage}`, max_output_tokens: 700 }),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const { raw, searched, belege } = readWeb(await r.json());
    if (!raw) throw new Error("leer");
    return { ...parse(raw), modus: searched ? "web" : "app", belege: searched ? belege : [] };
  } catch {
    const raw = await ask(WEB_SYSTEM.replace("recherchiere im Internet", "die Internet-Recherche ist gerade nicht verfügbar, sage das"), `DATEN:\n${daten}\n\nFRAGE: ${frage}`);
    const a = parse(raw);
    return { ...a, quelle: a.quelle || "App-Daten (Internet-Recherche gerade nicht erreichbar)", modus: "app_fallback", belege: [] };
  }
}
