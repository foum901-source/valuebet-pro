/** Scheinrechner: reine Rechenhilfe mit fairen Modellquoten. Keine Wettplattform, keine Einsatzempfehlung. Gespeichert nur auf diesem Gerät. */
export type Leg = { id: string; title: string; pick: string; odds: number; kickoff: string };
export type Slip = { id: string; name: string; legs: Leg[]; savedAt: string };
export const SLIP_KEY = "tp_schein", SLIPS_KEY = "tp_scheine", SLIP_EVENT = "tp-schein", MAX_LEGS = 12, MAX_SLIPS = 30;
const ID = /^[a-z0-9._-]{1,40}:\d{4,12}$/i;
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f<>]/g, " ").trim().slice(0, max) : "");
export function okLeg(x: any): Leg | null {
  const id = clean(x?.id, 60), title = clean(x?.title, 120), pick = clean(x?.pick, 40), odds = Number(x?.odds), kickoff = clean(x?.kickoff, 40);
  return ID.test(id) && title && pick && Number.isFinite(odds) && odds >= 1.01 && odds <= 1000 && Number.isFinite(Date.parse(kickoff)) ? { id, title, pick, odds: Math.round(odds * 100) / 100, kickoff } : null;
}
/** Liest gespeicherte Legs defensiv: Ungültiges fällt weg, ein Spiel zählt nur einmal. */
export function parseLegs(raw: string | null): Leg[] {
  try { const v = JSON.parse(raw ?? "[]"); const seen = new Set<string>(); return (Array.isArray(v) ? v : []).map(okLeg).filter((l): l is Leg => !!l && !seen.has(l.id) && !!seen.add(l.id)).slice(0, MAX_LEGS); } catch { return []; }
}
/** Pro Spiel nur ein Tipp: gleicher Tipp nochmal entfernt ihn, anderer Tipp ersetzt ihn. */
export function toggleLeg(legs: Leg[], leg: Leg): Leg[] {
  const l = okLeg(leg); if (!l) return legs;
  const same = legs.find((x) => x.id === l.id);
  if (same && same.pick === l.pick) return legs.filter((x) => x.id !== l.id);
  const rest = legs.filter((x) => x.id !== l.id);
  return rest.length >= MAX_LEGS ? legs : [...rest, l];
}
/** Gesamtquote = Produkt der Einzelquoten (reine Auszahlungsrechnung). Ohne Legs: undefined. */
export function totalOdds(legs: Leg[]): number | undefined {
  if (!legs.length) return undefined;
  const p = legs.reduce((a, l) => a * l.odds, 1);
  return Number.isFinite(p) ? Math.round(p * 100) / 100 : undefined;
}
export function parseSlips(raw: string | null): Slip[] {
  try { const v = JSON.parse(raw ?? "[]"); return (Array.isArray(v) ? v : []).map((s: any): Slip | null => { const legs = parseLegs(JSON.stringify(s?.legs ?? [])), id = clean(s?.id, 40), name = clean(s?.name, 40), savedAt = clean(s?.savedAt, 40); return id && legs.length && Number.isFinite(Date.parse(savedAt)) ? { id, name: name || "Mein Schein", legs, savedAt } : null; }).filter((s): s is Slip => !!s).filter((s, i, a) => a.findIndex((x) => x.id === s.id) === i).slice(0, MAX_SLIPS); } catch { return []; }
}

type SlipStorage = Pick<Storage, "getItem" | "setItem">;
type SaveResult = "saved" | "savedWithDraft" | "failed" | "changed" | "full";
/** Erst archivieren, dann genau den angezeigten Entwurf leeren. Auch der Zugriff auf localStorage kann scheitern. */
export function saveDraft(slip: Slip, getStorage: () => SlipStorage = () => window.localStorage): SaveResult {
  let storage: SlipStorage, draft: string | null;
  try {
    storage = getStorage();
    draft = storage.getItem(SLIP_KEY);
    if (!slip.legs.length || JSON.stringify(parseLegs(draft)) !== JSON.stringify(slip.legs)) return "changed";
    const saved = parseSlips(storage.getItem(SLIPS_KEY));
    if (saved.length >= MAX_SLIPS) return "full";
    storage.setItem(SLIPS_KEY, JSON.stringify([slip, ...saved]));
  } catch {
    return "failed";
  }
  try {
    if (storage.getItem(SLIP_KEY) !== draft) return "savedWithDraft";
    storage.setItem(SLIP_KEY, "[]");
    return "saved";
  } catch {
    return "savedWithDraft";
  }
}
