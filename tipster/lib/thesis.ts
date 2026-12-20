// Creator-Thesen (V5, Abschnitt 07): Ausgewertet wird nur gegen belegte Werte. Fehlt der Wert, bleibt die These offen. Freie Einschätzungen erhalten keine Wahrheitsnote.
export type Thesis = { id: string; author: string; text: string; kind: "pruefbar" | "meinung"; metric?: string; op?: ">=" | "<=" | "=="; value?: number; period?: string; publishedAt: string };
export type Observed = Record<string, number | null | undefined>;
export type Verdict = { status: "eingetroffen" | "nicht_eingetroffen" | "offen" | "meinung" | "ungueltig"; observed: number | null; reason: string };
/** startAt: bestätigter Beginn des Events (bei Kampfabenden des Einzelkampfs). Thesen nach Beginn zählen nicht rückwirkend; ohne bestätigten Beginn bleibt die Auswertung gesperrt. */
export function evaluateThesis(t: Thesis, obs: Observed, startAt: string | null): Verdict {
  if (t.kind === "meinung" || !t.metric || !t.op || typeof t.value !== "number") return { status: "meinung", observed: null, reason: "Persönliche Einschätzung. Sie wird nicht als richtig oder falsch gewertet." };
  const s = startAt ? Date.parse(startAt) : NaN, p = Date.parse(t.publishedAt);
  if (!Number.isFinite(s)) return { status: "offen", observed: null, reason: "Der Beginn ist nicht bestätigt. Die Auswertung bleibt vorläufig gesperrt." };
  if (!Number.isFinite(p) || p >= s) return { status: "ungueltig", observed: null, reason: "Nach Beginn veröffentlicht. Die These zählt nicht rückwirkend." };
  const v = obs[t.metric];
  if (typeof v !== "number" || !Number.isFinite(v)) return { status: "offen", observed: null, reason: "Beleg fehlt: Für diesen Zeitraum liegt kein Wert vor." };
  const ok = t.op === ">=" ? v >= t.value : t.op === "<=" ? v <= t.value : v === t.value;
  return { status: ok ? "eingetroffen" : "nicht_eingetroffen", observed: v, reason: `Beleg: ${v} (These: ${t.op === ">=" ? "mindestens" : t.op === "<=" ? "höchstens" : "genau"} ${t.value})` };
}
export const verdictLabel = (s: Verdict["status"]) => ({ eingetroffen: "Eingetroffen", nicht_eingetroffen: "Nicht eingetroffen", offen: "Offen", meinung: "Meinung", ungueltig: "Zählt nicht" })[s];
