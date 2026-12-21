import { describe, it, expect, vi, beforeEach } from "vitest";
import { createBellQueue, stateFrom, syncText, parseSync, type SendResult } from "../lib/bellsync";
import { actionDay } from "../lib/data";

const NOW = Date.UTC(2026, 11, 21, 15, 0);
describe("Glocke: Zustände nur aus echten Antworten", () => {
  it("Serverfehler, fehlende Verknüpfung und Erfolg sind getrennt", () => {
    expect(stateFrom(true, { status: 503, ok: false })).toBe("fehler");
    expect(stateFrom(true, { status: 0, ok: false })).toBe("fehler");
    expect(stateFrom(true, { status: 200, ok: true, telegram: false })).toBe("verbindung");
    expect(stateFrom(true, { status: 200, ok: true, telegram: null })).toBe("verbindung");
    expect(stateFrom(true, { status: 200, ok: true, telegram: true, zustellung: false })).toBe("bereit");
    expect(stateFrom(true, { status: 200, ok: true, telegram: true, zustellung: true })).toBe("aktiv");
    expect(stateFrom(false, { status: 200, ok: true })).toBe("aus");
    expect(stateFrom(false, { status: 500, ok: false })).toBe("abmeldefehler");
    expect(syncText("abmeldefehler")).toMatch(/Erinnerung kann noch kommen/);
  });
  it("Fehlertext klingt nie nach Erfolg", () => {
    for (const s of ["fehler", "verbindung", "bereit", "lokal"] as const) expect(syncText(s)).not.toMatch(/^Benachrichtigung eingerichtet|Du bekommst/);
    expect(syncText("fehler")).toMatch(/^Benachrichtigung nicht eingerichtet/);
    expect(syncText("fehler", "Erinnerungen sind gerade nicht verfügbar.")).toContain("nicht eingerichtet");
  });
  it("schnelles Antippen: höchstens eine Anfrage gleichzeitig, der letzte Wunsch gewinnt", async () => {
    const calls: boolean[] = [], states: string[] = [];
    let release: (() => void) | null = null;
    const send = vi.fn((_id: string, on: boolean) => { calls.push(on); return new Promise<SendResult>((r) => { release = () => r({ status: 200, ok: true, telegram: true, zustellung: true }); }); });
    const q = createBellQueue(send, (_id, s) => states.push(s));
    const p1 = q.request("ger.1:1", true); q.request("ger.1:1", false); q.request("ger.1:1", true); q.request("ger.1:1", false);
    expect(calls).toEqual([true]); // nur eine Anfrage unterwegs
    release!(); await Promise.resolve(); await Promise.resolve();
    release!(); await p1;
    expect(calls).toEqual([true, false]); // danach genau der letzte Wunsch
    expect(states.filter((s) => s !== "einrichten")).toEqual(["aus"]); // kein veralteter Zwischenstand gemeldet
  });
  it("Wunsch entspricht wieder dem Gesendeten: keine zweite Anfrage", async () => {
    let release: (() => void) | null = null;
    const send = vi.fn(() => new Promise<SendResult>((r) => { release = () => r({ status: 200, ok: true, telegram: false }); }));
    const states: string[] = [], q = createBellQueue(send, (_id, s) => states.push(s));
    const p = q.request("ger.1:2", true); q.request("ger.1:2", false); q.request("ger.1:2", true);
    release!(); await p;
    expect(send).toHaveBeenCalledTimes(1); expect(states.at(-1)).toBe("verbindung");
  });
  it("Netzwerkfehler wird Fehler, erneuter Versuch schickt wieder", async () => {
    const send = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ status: 200, ok: true, telegram: true, zustellung: true });
    const states: string[] = [], q = createBellQueue(send, (_id, s) => states.push(s));
    await q.request("ger.1:3", true); expect(states.at(-1)).toBe("fehler");
    await q.retry("ger.1:3"); expect(states.at(-1)).toBe("aktiv"); expect(send).toHaveBeenCalledTimes(2);
  });
  it("erneutes Einrichten mit gleichem Wunsch schickt genau einmal neu", async () => {
    const send = vi.fn().mockResolvedValueOnce({ status: 503, ok: false }).mockResolvedValueOnce({ status: 200, ok: true, telegram: true, zustellung: true });
    const states: string[] = [], q = createBellQueue(send, (_id, s) => states.push(s));
    await q.request("ger.1:4", true); expect(states.at(-1)).toBe("fehler");
    await q.request("ger.1:4", true); expect(send).toHaveBeenCalledTimes(1);
    await q.force("ger.1:4", true); expect(send).toHaveBeenCalledTimes(2); expect(states.at(-1)).toBe("aktiv");
  });
  it("gespeicherte Zustände: 'einrichten' und Unsinn überleben kein Neuladen", () => {
    expect(parseSync(JSON.stringify({ "ger.1:1": "aktiv", "ger.1:2": "einrichten", "x": "aktiv", "ger.1:3": "erfunden", "ger.1:4": "fehler" }))).toEqual({ "ger.1:1": "aktiv", "ger.1:4": "fehler" });
    expect(parseSync("kaputt")).toEqual({});
  });
});
describe("Tipp und Glocke für zukünftige Spiele: Tageshinweis", () => {
  it("heute, morgen, Tag 7, 14, 30 gültig; Tag 32, Vorgestern und Unsinn nicht", () => {
    const d = (n: number) => new Date(NOW + n * 864e5).toISOString().slice(0, 10).replaceAll("-", "");
    for (const n of [0, 1, 7, 14, 30, 31, -1]) expect(actionDay(d(n), NOW), `Tag ${n}`).toBe(d(n));
    for (const n of [32, -2]) expect(actionDay(d(n), NOW), `Tag ${n}`).toBeNull();
    for (const bad of ["20261340", "2026122", "abc", 20261221, null, undefined, "20260230"]) expect(actionDay(bad, NOW)).toBeNull();
  });
});
