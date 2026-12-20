// Fightcard-Logik (F06, F07, X14): Reihenfolge, Vorkampf-Erinnerung und private Rundenwertung. Reine Funktionen, keine erfundenen Werte.
import type { TimeKind } from "./sport";
import { completedRounds, type FightResult, type RoundCall } from "./result";
export type { RoundCall };
export type Bout = { id: string; order: number; a: string; b: string; cls: string; title?: boolean; main?: boolean; status: "pre" | "live" | "post" | "abgesagt"; timeKind: TimeKind; startsAt: string | null; result: FightResult; changed?: string };
/** Aktuelle Reihenfolge ohne abgesagte Kämpfe. */
export const running = (card: Bout[]) => card.filter((b) => b.status !== "abgesagt").sort((x, y) => x.order - y.order);
/** Der direkt vorherige Kampf nach aktueller Reihenfolge. Abgesagte Kämpfe werden übersprungen, für den ersten Kampf gibt es keinen. */
export function previousBout(card: Bout[], id: string): Bout | null {
  const l = running(card), i = l.findIndex((b) => b.id === id);
  return i > 0 ? l[i - 1] : null;
}
export type Reminder = { kind: "ok"; bout: Bout; exact: boolean } | { kind: "grenze"; why: string };
/** Woran die Glocke eines Kampfs hängt: am bestätigten Beginn des Vorkampfs. Wo das nicht geht, wird die Grenze genannt statt ein Beginn erfunden. */
export function reminderFor(card: Bout[], id: string): Reminder {
  const me = card.find((b) => b.id === id);
  if (!me || me.status === "abgesagt") return { kind: "grenze", why: "Dieser Kampf wurde abgesagt. Es gibt keine Erinnerung." };
  if (me.status !== "pre") return { kind: "grenze", why: "Dieser Kampf läuft schon oder ist beendet." };
  const p = previousBout(card, id);
  if (!p) return { kind: "grenze", why: "Das ist der erste Kampf des Abends. Es gibt keinen Vorkampf, an dem die Erinnerung hängen könnte." };
  if (p.status !== "pre") return { kind: "grenze", why: `Der Vorkampf (${p.a} gegen ${p.b}) ${p.status === "live" ? "läuft bereits" : "ist schon beendet"}. Der Kampf kann jederzeit beginnen.` };
  return { kind: "ok", bout: p, exact: p.timeKind === "bestaetigt" };
}
/** Fällige Erinnerungen, wenn ein Kampf beginnt: alle gemerkten Kämpfe, deren Vorkampf (nach aktueller Reihenfolge) gerade startet. Je gemerktem Kampf gibt es höchstens eine Meldung (sent enthält die schon gemeldeten Kampf-IDs), auch wenn sich die Reihenfolge später noch einmal ändert. */
export function dueOnStart(card: Bout[], startedId: string, bells: ReadonlySet<string>, sent: ReadonlySet<string>): { bout: Bout; prev: Bout }[] {
  return running(card).filter((b) => bells.has(b.id) && b.status === "pre" && !sent.has(b.id)).flatMap((b) => {
    const p = previousBout(card, b.id);
    return p && p.id === startedId ? [{ bout: b, prev: p }] : [];
  });
}
/** Eigene Rundenwertung nach dem 10-Punkte-System (10:9 für die Siegerin oder den Sieger der Runde, 10:10 bei Gleichstand). Privat, bis sie fixiert wird. */
export type Card = { calls: (RoundCall | null)[]; locked: boolean };
export const emptyCard = (): Card => ({ calls: [], locked: false });
/** Trägt eine Runde ein. Gewertet werden nur vollständig ausgetragene Runden; fixierte Karten ändern sich nicht mehr. */
export function callRound(c: Card, i: number, call: RoundCall | null, r: FightResult): Card {
  if (c.locked || !Number.isInteger(i) || i < 0 || i >= completedRounds(r)) return c;
  const calls = [...c.calls]; while (calls.length <= i) calls.push(null);
  calls[i] = call;
  return { ...c, calls };
}
export const lockCard = (c: Card): Card => ({ ...c, locked: true });
/** Summe der eigenen Karte über die gewerteten Runden. Runden ohne Eintrag und nie ausgetragene Runden zählen nicht und werden nicht ergänzt. */
export function cardTotals(c: Card, r: FightResult): { a: number; b: number; scored: number } {
  let a = 0, b = 0, scored = 0;
  for (let i = 0; i < Math.min(completedRounds(r), c.calls.length); i++) { const x = c.calls[i]; if (!x) continue; scored++; a += x === "b" ? 9 : 10; b += x === "a" ? 9 : 10; }
  return { a, b, scored };
}
export function parseCard(raw: unknown): Card {
  const o = raw as Card;
  if (!o || typeof o !== "object" || !Array.isArray(o.calls)) return emptyCard();
  return { calls: o.calls.slice(0, 15).map((x) => (x === "a" || x === "b" || x === "even" ? x : null)), locked: o.locked === true };
}
