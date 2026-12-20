import { describe, it, expect } from "vitest";
import { isPublicPath, previewOn } from "../lib/publicPreview";
describe("Öffentliche Vorschau", () => {
  it("nur mit PUBLIC_PREVIEW=1", () => { expect(previewOn("1")).toBe(true); for (const v of [undefined, "", "0", "true"]) expect(previewOn(v)).toBe(false); });
  it("lesende Seiten sind frei", () => { for (const p of ["/", "/live", "/entdecken", "/profil", "/meine-tipps", "/spiel/nba%3A1", "/ligen/eng.1", "/premium", "/api/live", "/analysen", "/analysen/creator", "/community", "/demo", "/demo/e/fb1", "/team/eng.1/337"]) expect(isPublicPath(p, "GET")).toBe(true); });
  it("Schreibzugriffe und Personenbezug bleiben gesperrt", () => {
    for (const p of ["/api/chat", "/api/tipp", "/tippspielx", "/api/kommentar", "/admin", "/tippspiel", "/chat", "/api/telegram-link", "/api/credits", "/spielx", "/scheine", "/analysen/werkzeuge", "/analysen/werkzeuge/x", "/value", "/api/glocke", "/api/tipp"]) expect(isPublicPath(p, "GET")).toBe(false);
    expect(isPublicPath("/", "POST")).toBe(false); expect(isPublicPath("/api/live", "POST")).toBe(false);
  });
});
