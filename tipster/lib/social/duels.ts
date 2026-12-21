// Auswertung nach Spielende (läuft im täglichen Auswertungs-Job): Fan-Duelle anhand bestätigter Endstände und Credits für richtige Tipps.
// Reine Meinungen (ohne Spiel und Ausgang) werden nie bewertet. Geschlossene Prognosen ändern sich nicht: Ergebnis wird einmal gesetzt.
import { rest } from "@/lib/db";
import { getMatch } from "@/lib/data";
import { decidedByShootout } from "@/lib/redaktion";
import { notify } from "@/lib/social/core";
import { award, awardOrThrow } from "@/lib/economy";
import { loadScored } from "@/lib/ranking";
import { sportOfSlug } from "@/lib/ev";

/** Ausgang aus einem Endstand. Im Fußball entschiedenes Elfmeterschießen nach Gleichstand: kein verlässlicher Sieger in den Daten, also "void". */
export function outcome(sport: string, hs: number, as: number, shootout: boolean): "H" | "D" | "A" | "void" {
  if (hs > as) return "H";
  if (as > hs) return "A";
  if (sport === "fussball") return shootout ? "void" : "D";
  return "void"; // Eishockey oder Basketball mit Gleichstand: unvollständige Daten
}
type Duel = { id: string; fixture_id: string; claim: "H" | "D" | "A"; closes_at: string; created_by: string | null };
export async function settleDuels(now = Date.now()): Promise<{ geprueft: number; ausgewertet: number }> {
  const from = new Date(now - 14 * 864e5).toISOString(), to = new Date(now - 3 * 3600e3).toISOString();
  const duels = await rest<Duel[]>(`polls?claim=not.is.null&result=is.null&closes_at=lt.${to}&closes_at=gte.${from}&select=id,fixture_id,claim,closes_at,created_by&limit=500`);
  let n = 0;
  for (const d of duels) {
    const day = d.closes_at.slice(0, 10).replaceAll("-", "");
    const m = await getMatch(d.fixture_id, day).catch(() => null);
    // Verlegt, abgesagt oder nach 7 Tagen noch ohne Endstand: ungültig (void), damit nichts ewig auf "Auswertung nach Spielende" steht.
    const stale = now - Date.parse(d.closes_at) > 7 * 864e5;
    const done = !!m && m.state === "post" && m.homeScore != null && m.awayScore != null;
    if (!done && !stale) continue;
    const res = done ? outcome(sportOfSlug(m!.slug), m!.homeScore!, m!.awayScore!, decidedByShootout(m!)) : "void";
    // Erst auszahlen (Schlüssel je Duell und Person, doppelte Läufe zahlen nicht doppelt), dann das Ergebnis setzen.
    // Scheitert eine Gutschrift, bleibt das Duell offen und der nächste Lauf versucht es erneut.
    const votes = await rest<{ device_id: string; option_idx: number }[]>(`poll_votes?poll_id=eq.${d.id}&select=device_id,option_idx&limit=1000`);
    const people = new Map(votes.map((v) => [v.device_id, v.option_idx]));
    if (d.created_by && !people.has(d.created_by)) people.set(d.created_by, 0); // Wer die These aufstellt, stimmt ihr zu
    let paid = true;
    if (res !== "void") for (const [dev, opt] of people) if ((opt === 0) === (res === d.claim)) { try { await awardOrThrow(dev, "duell_richtig", `${d.id}:${dev}`, d.id); } catch { paid = false; } }
    if (!paid) continue;
    // Nur setzen, wenn noch kein Ergebnis steht; nur der Lauf, der die Zeile wirklich ändert, benachrichtigt.
    const changed = await rest<{ id: string }[]>(`polls?id=eq.${d.id}&result=is.null`, { method: "PATCH", prefer: "return=representation", body: JSON.stringify({ result: res, settled_at: new Date().toISOString(), is_open: false }) });
    if (!changed.length) continue;
    n++;
    const post = (await rest<{ id: string }[]>(`posts?poll_id=eq.${d.id}&select=id&limit=1`))[0];
    for (const dev of people.keys()) await notify(dev, "duel_result", null, "post", post?.id ?? d.id, `duel:${d.id}`);
  }
  return { geprueft: duels.length, ausgewertet: n };
}
/** Credits und Benachrichtigung für richtige Tipps (gleicher Schlüssel wie beim Nachtragen: nie doppelt). */
export async function rewardTips(now = Date.now()): Promise<number> {
  const { scored } = await loadScored(), since = now - 5 * 864e5;
  let n = 0;
  for (const s of scored) {
    if (!s.correct || Date.parse(s.tip.kickoff) < since) continue;
    if (await award(s.tip.device_id, "tipp_richtig", `${s.tip.device_id}:${s.tip.fixture_id}`, s.tip.fixture_id)) { n++; await notify(s.tip.device_id, "tip_result", null, "fixture", s.tip.fixture_id, `tip:${s.tip.fixture_id}`); }
  }
  return n;
}
