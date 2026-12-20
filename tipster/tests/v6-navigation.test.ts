import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
// Wechsel, die nur die Angaben hinter dem Fragezeichen ändern (Tag, Sportart, Meldung, Reiter), müssen jedes Mal ankommen.
//
// GEMESSEN am 20.12.2026 (installiert: next 15.5.31 mit mitgeliefertem React 19.2-canary), lokal mit tools/e2e als wiederkehrendes Gerät:
// Liegt um die Seite ein Ladezustand, der schon Inhalt zeigt (app/loading.tsx oder ein Suspense um children im Layout), blieb ein Tipp
// immer wieder ohne Wirkung. Die Antwort des Servers war da, die Ansicht wechselte aber erst mit der nächsten Aktualisierung der Seite,
// im Versuch nach 29 Sekunden (die Uhr der Seite tickt alle 30 Sekunden). Zahlen und Tabelle: docs/V6_STATUS.md.
//
// VERMUTET nach Lesen des Codes, nicht bewiesen: Next.js holt die Seite in diesem Fall erst beim Zeichnen nach, und React verliert ein Wecksignal,
// das während des Zeichnens eintrifft (pingSuspendedRoot bei "suspended with delay" in der Renderphase). Eine Reparatur in der App habe ich nicht gefunden,
// nur zwei Wege, es zu vermeiden und abzufangen:
//   1. kein Ladezustand um die Seite: Beim Wechsel bleibt die alte Ansicht stehen, der angetippte Link zeigt den Fortschritt (components/Link.tsx, Pending.tsx);
//   2. ein Anstoß, solange etwas aussteht (useNudge, Nudge): Jede Aktualisierung lässt React einen hängenden Wechsel erneut versuchen.
//
// Dieser Test prüft nur die Layouts. Ladezustände innerhalb einer Seite (Meldungen unter Heute, weitere Spieltage einer Liga) sind erlaubt;
// für sie gibt es den Anstoß und die wiederholten Wechsel in tools/e2e/flow.cjs.
const ROOT = join(__dirname, ".."), APP = join(ROOT, "app");
function walk(dir: string): string[] { return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; }); }
const rel = (p: string) => p.slice(ROOT.length + 1).replace(/\\/g, "/");
const code = [...walk(APP), ...walk(join(ROOT, "components")), ...walk(join(ROOT, "lib"))].filter((p) => /\.(tsx|ts)$/.test(p));
describe("Navigation: kein Ladezustand um die Seite", () => {
  it("es gibt keine loading.tsx oder loading.js", () => {
    const hits = walk(APP).filter((p) => /[\\/]loading\.(tsx|ts|jsx|js)$/.test(p)).map(rel);
    expect(hits, "Eine loading-Datei bringt den hängenden Wechsel zurück (siehe Kommentar oben)").toEqual([]);
  });
  it("kein Layout und keine Vorlage enthält ein Suspense", () => {
    for (const p of walk(APP).filter((x) => /[\\/](layout|template)\.tsx$/.test(x))) expect(/Suspense/.test(readFileSync(p, "utf8")), `${rel(p)}: Suspense in einem Layout umschließt die Seite`).toBe(false);
  });
  it("jede Datei nimmt den Link der App, nicht den von Next.js direkt", () => {
    const direct = code.filter((p) => /["']next\/link["']/.test(readFileSync(p, "utf8"))).map(rel).sort();
    expect(direct, "Seiten und Bausteine importieren Link aus @/components/Link (zeigt den Fortschritt und fängt hängende Wechsel ab)").toEqual(["components/Link.tsx", "components/Pending.tsx"]);
  });
  it("der Link der App setzt die Rückmeldung in jeden Link, das Layout den allgemeinen Anstoß", () => {
    expect(readFileSync(join(ROOT, "components", "Link.tsx"), "utf8")).toMatch(/<NextLink \{\.\.\.p\}>\{children\}<Pending \/><\/NextLink>/);
    const pending = readFileSync(join(ROOT, "components", "Pending.tsx"), "utf8");
    expect(pending).toMatch(/useNudge\(pending\)/);
    expect(readFileSync(join(APP, "layout.tsx"), "utf8")).toContain("<Nudge />");
    expect(readFileSync(join(ROOT, "components", "Today.tsx"), "utf8"), "Wechsel über den Router (Tag, Event) brauchen den Anstoß ebenfalls").toContain("<NudgeWhile on={pending} />");
  });
  it("installiert ist ein Next.js, das den Zustand eines Links kennt (useLinkStatus, ab 15.3)", () => {
    const v = JSON.parse(readFileSync(join(ROOT, "node_modules", "next", "package.json"), "utf8")).version as string, [maj, min] = v.split(".").map(Number);
    expect(maj > 15 || (maj === 15 && min >= 3), `next ${v}`).toBe(true);
  });
});
