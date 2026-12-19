import { describe, it, expect } from "vitest";
import { cronAllowed } from "../lib/cron";
const r = (a?: string) => new Request("http://x", { headers: a ? { authorization: a } : {} });
describe("Cron-Schutz", () => {
  it("ohne Geheimnis bleibt alles offen", () => expect(cronAllowed(r(), undefined)).toBe(true));
  it("mit Geheimnis nur mit passendem Token", () => { expect(cronAllowed(r("Bearer abc"), "abc")).toBe(true); expect(cronAllowed(r("Bearer abd"), "abc")).toBe(false); expect(cronAllowed(r(), "abc")).toBe(false); expect(cronAllowed(r("Bearer abcd"), "abc")).toBe(false); });
});
