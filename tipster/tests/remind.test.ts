import { describe, it, expect } from "vitest";
import { parseMinutes, dueReminders, resultCandidates, parseLink, makeCode, type Reminder } from "../lib/remind";
const r = (o: Partial<Reminder> = {}): Reminder => ({ device_id: "d", fixture_id: "ger.1:1234", minutes: 30, kickoff: "2026-12-19T15:00:00Z", home: "A", away: "B", sent_at: null, result_sent_at: null, ...o });
const T = (s: string) => Date.parse(s);
describe("Minuten", () => { it("nimmt 1 bis 180, rundet Kommazahlen, lehnt Rest ab", () => { expect(parseMinutes("45")).toBe(45); expect(parseMinutes("1,4")).toBe(1); expect(parseMinutes(0)).toBeNull(); expect(parseMinutes(181)).toBeNull(); expect(parseMinutes("abc")).toBeNull(); expect(parseMinutes(null)).toBeNull(); }); });
describe("Fälligkeit", () => {
  it("fällig im Zeitfenster, nicht davor, nicht doppelt, nicht veraltet", () => {
    expect(dueReminders([r()], T("2026-12-19T14:29:00Z"))).toHaveLength(0);
    expect(dueReminders([r()], T("2026-12-19T14:30:00Z"))).toHaveLength(1);
    expect(dueReminders([r({ sent_at: "x" })], T("2026-12-19T14:45:00Z"))).toHaveLength(0);
    expect(dueReminders([r()], T("2026-12-19T15:11:00Z"))).toHaveLength(0);
  });
  it("Ergebnis erst nach 90 Minuten und nur einmal", () => {
    expect(resultCandidates([r()], T("2026-12-19T16:00:00Z"))).toHaveLength(0);
    expect(resultCandidates([r()], T("2026-12-19T16:31:00Z"))).toHaveLength(1);
    expect(resultCandidates([r({ result_sent_at: "x" })], T("2026-12-19T16:31:00Z"))).toHaveLength(0);
    expect(resultCandidates([r()], T("2026-12-20T04:00:00Z"))).toHaveLength(0);
  });
});
describe("Link-Code", () => { it("erkennt Befehl und erzeugt gültige Codes", () => { expect(parseLink("/link abc123")).toBe("ABC123"); expect(parseLink("/start@MeinBot XYZ789")).toBe("XYZ789"); expect(parseLink("/link abc")).toBeNull(); expect(parseLink(5)).toBeNull(); expect(makeCode()).toMatch(/^[A-Z0-9]{6}$/); }); });
