/** Community-Abstimmung: Reine Logik (ohne Datenbank), damit sie testbar ist. */
export const PICKS = ["H", "D", "A"] as const;
export type VotePick = (typeof PICKS)[number];
export const isPick = (x: unknown): x is VotePick => typeof x === "string" && (PICKS as readonly string[]).includes(x);
export const isFixtureId = (x: unknown): x is string => typeof x === "string" && /^[a-z0-9._-]{1,40}:\d{4,12}$/i.test(x);
export type VoteRow = { pick: string; is_host: boolean; mine: boolean };
export type Tally = { H: number; D: number; A: number; n: number; host: VotePick | null; mine: VotePick | null };
/** Zaehlt gueltige Stimmen. Ungueltige Werte werden ignoriert. */
export function tally(rows: VoteRow[]): Tally {
  const t: Tally = { H: 0, D: 0, A: 0, n: 0, host: null, mine: null };
  for (const r of rows) {
    if (!isPick(r.pick)) continue;
    t[r.pick]++; t.n++;
    if (r.is_host) t.host = r.pick;
    if (r.mine) t.mine = r.pick;
  }
  return t;
}
/** Abstimmung ist nur vor dem Anstoss moeglich (sonst waere sie keine Vorhersage). */
export const votingOpen = (state: string, kickoffIso: string, now = Date.now()) => state === "pre" && Date.parse(kickoffIso) > now;
