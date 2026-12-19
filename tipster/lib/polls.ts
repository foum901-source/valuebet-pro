/** Host-Fragen: reine Logik (Validierung, Zaehlung). Eingaben sind nicht vertrauenswuerdig. */
const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
export type PollInput = { question: string; options: string[] };
export function validatePoll(q: unknown, o: unknown): { ok: true; value: PollInput } | { ok: false; error: string } {
  const question = clean(q, 140);
  if (question.length < 3) return { ok: false, error: "Die Frage ist zu kurz (mindestens 3 Zeichen)." };
  const options = (Array.isArray(o) ? o : []).map((x) => clean(x, 40)).filter(Boolean);
  if (new Set(options.map((x) => x.toLowerCase())).size !== options.length) return { ok: false, error: "Antworten dürfen sich nicht doppeln." };
  if (options.length < 2 || options.length > 4) return { ok: false, error: "Es braucht 2 bis 4 Antworten." };
  return { ok: true, value: { question, options } };
}
export type PollTally = { counts: number[]; n: number; mine: number | null };
export function tallyPoll(optionCount: number, rows: { option_idx: number; mine: boolean }[]): PollTally {
  const counts = Array(optionCount).fill(0) as number[]; let n = 0, mine: number | null = null;
  for (const r of rows) { if (!Number.isInteger(r.option_idx) || r.option_idx < 0 || r.option_idx >= optionCount) continue; counts[r.option_idx]++; n++; if (r.mine) mine = r.option_idx; }
  return { counts, n, mine };
}
