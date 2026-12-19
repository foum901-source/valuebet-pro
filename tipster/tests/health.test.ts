import { describe, it, expect } from "vitest";
import { summarize, timed } from "../lib/health";
describe("Health", () => {
  it("alles ok / Zusatzdienst fehlt / Pflichtdienst fehlt", () => {
    expect(summarize([{ name: "ESPN", ok: true }, { name: "Datenbank", ok: true }])).toBe("ok");
    expect(summarize([{ name: "ESPN", ok: true }, { name: "Telegram", ok: false }])).toBe("eingeschraenkt");
    expect(summarize([{ name: "Datenbank", ok: false }, { name: "Telegram", ok: true }])).toBe("gestoert");
  });
  it("timed fängt Fehler und kürzt die Meldung", async () => {
    const r = await timed("X", async () => { throw new Error("a".repeat(300)); });
    expect(r.ok).toBe(false); expect(r.note!.length).toBe(80);
    expect((await timed("Y", async () => 1)).ok).toBe(true);
  });
});
