import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GATE_MATCHER, gateRuns, isPublicPath, previewOn } from "../lib/publicPreview";
describe("Öffentliche Vorschau", () => {
  it("nur mit PUBLIC_PREVIEW=1", () => { expect(previewOn("1")).toBe(true); for (const v of [undefined, "", "0", "true"]) expect(previewOn(v)).toBe(false); });
  it("lesende Seiten sind frei", () => { for (const p of ["/", "/live", "/entdecken", "/profil", "/meine-tipps", "/spiel/nba%3A1", "/ligen/eng.1", "/premium", "/api/live", "/analysen", "/analysen/creator", "/community", "/demo", "/demo/e/fb1", "/team/eng.1/337"]) expect(isPublicPath(p, "GET")).toBe(true); });
  it("Schreibzugriffe und Personenbezug bleiben gesperrt", () => {
    for (const p of ["/api/chat", "/api/tipp", "/tippspielx", "/api/kommentar", "/admin", "/tippspiel", "/chat", "/api/telegram-link", "/api/credits", "/spielx", "/scheine", "/analysen/werkzeuge", "/analysen/werkzeuge/x", "/value", "/api/glocke", "/api/tipp"]) expect(isPublicPath(p, "GET")).toBe(false);
    expect(isPublicPath("/", "POST")).toBe(false); expect(isPublicPath("/api/live", "POST")).toBe(false);
  });
});
// Navigation und Dialoge der App erscheinen nur, wo die Zugangsprüfung gelaufen ist (components/AppControls.tsx).
describe("Wo die Zugangsprüfung läuft", () => {
  it("die Regel ist dieselbe wie der matcher in middleware.ts", () => {
    const src = readFileSync(join(__dirname, "..", "middleware.ts"), "utf8");
    const m = /export const config = \{ matcher: \[("(?:[^"\\]|\\.)*")\] \};/.exec(src);
    expect(m, "matcher in middleware.ts nicht gefunden").not.toBeNull();
    expect(JSON.parse(m![1])).toBe(GATE_MATCHER);
  });
  it("auf den Seiten der App läuft sie", () => {
    for (const p of ["/", "/live", "/ligen", "/ligen/eng.1", "/nachrichten", "/spiel/ger.1%3A123", "/team/eng.1/337", "/profil", "/einstellungen", "/chat", "/api/auswahl", "/api/tipp", "/demo/e/fb1", "/funktionen/zugangscode"]) expect(gateRuns(p), p).toBe(true);
  });
  it("ausgenommen sind nur die Zugangsseite, ihre Schnittstelle, die Zeitgeber und echte Dateien (V6.2)", () => {
    for (const p of ["/zugang", "/zugang/", "/zugang/x", "/api/zugang", "/api/zugang/status", "/favicon.ico", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/apple-icon.png", "/_next/static/chunks/x.js", "/_next/image", "/api/telegram", "/api/settle", "/api/snapshot", "/api/erinnerung"]) expect(gateRuns(p), p).toBe(false);
  });
  it("jede andere Adresse läuft durch die Prüfung, auch mit Bild-Endung oder ähnlichem Namen", () => {
    for (const p of ["/ligen/bundesliga.png", "/spiel/ger.1%3A123.png", "/team/eng.1/337.jpg", "/x.svg", "/a/b/c.webp", "/x.PNG", "/zugangxyz", "/favicon.icox", "/manifest.webmanifestx", "/icon-193.png", "/icon-192.png/x", "/api/telegram-link", "/api/settlex", "/api/zugangx"]) expect(gateRuns(p), p).toBe(true);
  });
  it("im Zweifel gilt ein Pfad als ungeprüft (Großschreibung bei ausgenommenen Pfaden)", () => {
    for (const p of ["/Zugang", "/FAVICON.ICO", "/API/ZUGANG/status"]) expect(gateRuns(p), p).toBe(false);
  });
});
