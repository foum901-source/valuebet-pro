/** Tagesüberblick aus den Spielen eines Tages. Reine Funktion, nur Modellwerte, keine Quoten. */
type M = { id: string; home: string; away: string; league: string; kickoff: string; state: string; model?: { quality?: string; picks: { market: string; pick: string; prob: number }[] } };
export type Ueberblick = { spiele: number; mitModell: number; ligen: number; klarste: { id: string; home: string; away: string; league: string; pick: string; prob: number }[] };
export function ueberblick(matches: M[], limit = 3): Ueberblick {
  const pre = matches.filter((m) => m.state === "pre");
  const withModel = pre.filter((m) => m.model && m.model.quality !== "niedrig");
  const klarste = withModel.map((m) => { const e = m.model!.picks.filter((p) => p.market === "Ergebnis"); const t = e.reduce((a, b) => (b.prob > a.prob ? b : a), e[0]); return t ? { id: m.id, home: m.home, away: m.away, league: m.league, pick: t.pick, prob: t.prob } : null; })
    .filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => b.prob - a.prob || a.id.localeCompare(b.id)).slice(0, limit);
  return { spiele: pre.length, mitModell: withModel.length, ligen: new Set(pre.map((m) => m.league)).size, klarste };
}
/** Ab 12 Uhr Berliner Zeit. */
export const ueberblickOffen = (now: Date = new Date()) => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Berlin" }).formatToParts(now).find((x) => x.type === "hour")?.value) >= 12;
