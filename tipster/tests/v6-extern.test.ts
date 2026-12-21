import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { extTarget } from "../lib/extern";
import { FEATURES } from "../lib/features";
import { AREAS, MORE } from "../lib/navtree";

describe("Fremde Webseiten: Ziel des Bestätigungsdialogs", () => {
  it("lässt nur https zu und zeigt den Rechnernamen ohne www", () => {
    expect(extTarget("https://www.sportschau.de/fussball/a.html", "Sportschau")).toEqual({ url: "https://www.sportschau.de/fussball/a.html", host: "sportschau.de", name: "Sportschau" });
    expect(extTarget("https://newsfeed.kicker.de/x?y=1")?.host).toBe("newsfeed.kicker.de");
  });
  it("öffnet nichts bei http, Skript-Adressen, Zugangsdaten in der Adresse, lokalen Namen oder Unsinn", () => {
    for (const u of ["http://www.sportschau.de/a", "javascript:alert(1)", "data:text/html,<b>x</b>", "https://user:pw@kicker.de/x", "https://kicker.de@evil.example/x".replace("https://kicker.de@", "https://kicker.de:pw@"), "https://localhost/x", "//kicker.de/x", "/intern", "", "kicker.de", `https://a.de/${"x".repeat(2100)}`, null, undefined, 5, {}]) expect(extTarget(u)).toBeNull();
  });
  it("der angezeigte Rechnername ist immer der echte (kein Name vor einem @)", () => {
    expect(extTarget("https://sportschau.de@evil.example/x")).toBeNull();
    expect(extTarget("https://sportschau.de.evil.example/x")?.host).toBe("sportschau.de.evil.example");
  });
  it("säubert und kürzt den Namen der Quelle", () => {
    expect(extTarget("https://a.example/x", "  Sport\u202Eschau\n ")?.name).toBe("Sport schau");
    expect(extTarget("https://a.example/x", "n".repeat(200))?.name).toHaveLength(60);
    expect(extTarget("https://a.example/x")?.name).toBe("");
  });
});

// Regel im Code: Keine Seite enthält einen direkten Link auf eine fremde Webseite. Fremde Ziele gibt es nur über ExtButton, der echte Link steht allein im Bestätigungsdialog (components/Ext.tsx).
// Das hier ist eine Suche im Quelltext nach bekannten Mustern, kein Beweis: Sie erkennt Ziele an ihrer Schreibweise, nicht an ihrem Wert. Die zweite Sicherung ist die Prüfung im Browser
// (tools/e2e/flow.cjs), die auf den Hauptseiten jeden Link, jedes Formular und jede Fläche mit fremder Adresse meldet.
const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) ? [p] : []; });
const ALL_SRC = [...files("app"), ...files("components")].filter((p) => p !== join("components", "Ext.tsx")).map((p) => ({ p, s: readFileSync(p, "utf8") }));
const SRC = ALL_SRC.filter((x) => x.p.endsWith(".tsx"));
// Interne Ziele: fester Pfad oder Sprungmarke, Vorlage mit führendem Schrägstrich, oder ein bekannter Baustein, der nur App-Adressen liefert.
const INTERNAL = /^(?:"(?:\/(?!\/)|#)|\{`\/(?!\/)|\{`\$\{matchHref\(|\{(?:matchHref\(|href[({}]|url\(|flipHref\(\)|listHref\}|compareHref\}|anchor\}|(?:e|m|f|r|s|t|next|nextComp)\.href\}|q\(m\.id\)\}|(?:a|x|m|s)\.h\}|all \? hrefMine : hrefAll\}|guest \? "\/zugang" : "\/tippspiel"\}|(?:noSrc\[0\]|g\.sport) === "mma" \? "\/demo\/kampfabend" : `\/demo\?s=))/;
describe("Fremde Webseiten: kein direkter Link im Code", () => {
  it("jeder Link (a und Link) zeigt auf ein Ziel in der App", () => {
    const bad: string[] = [];
    for (const { p, s } of SRC) for (const m of s.matchAll(/<(a|Link)\b/g)) {
      const seg = s.slice(m.index! + m[0].length, m.index! + m[0].length + 500), h = seg.match(/\shref=([\s\S]{0,70})/);
      if (!h) { bad.push(`${p}: <${m[1]}> ohne erkennbares href`); continue; }
      if (!INTERNAL.test(h[1])) bad.push(`${p}: <${m[1]} href=${h[1].slice(0, 50)}`);
    }
    expect(bad, "Fremde Seiten nur über ExtButton (components/Ext.tsx). Ein neues internes Ziel in INTERNAL eintragen.").toEqual([]);
  });
  it("kein Code öffnet ein Fenster oder wechselt die Adresse auf ein fremdes Ziel", () => {
    const bad: string[] = [];
    for (const { p, s } of ALL_SRC) {
      if (/\bopen\(\s*["'`]https?:|window\.open\(|window\[["']open["']\]/.test(s)) bad.push(`${p}: Fenster öffnen`);
      for (const m of s.matchAll(/location(?:\.href)?\s*=(?!=)\s*([^;]{0,40})|location\.(?:assign|replace)\(\s*([^;]{0,40})/g)) { const v = (m[1] ?? m[2] ?? "").trim(); if (!/^"\/(?!\/)/.test(v)) bad.push(`${p}: location → ${v}`); }
      for (const m of s.matchAll(/router\.(?:push|replace)\(\s*(["'`])([^"'`]{0,12})/g)) if (!/^\/(?!\/)/.test(m[2]) && !m[2].startsWith("$")) bad.push(`${p}: router → ${m[2]}`);
      for (const m of s.matchAll(/<form\b[^>]{0,200}?\saction=([^\s>]{0,40})/g)) if (!/^(?:"\/(?!\/)|\{)/.test(m[1])) bad.push(`${p}: Formular → ${m[1]}`);
      for (const m of s.matchAll(/target="_blank"/g)) { const tag = s.slice(Math.max(0, s.lastIndexOf("<", m.index!)), m.index!); if (!/href=(?:"\/|\{`\/)/.test(tag)) bad.push(`${p}: neues Fenster ohne internes Ziel`); }
    }
    expect(bad).toEqual([]);
  });
  it("Navigation und Funktionsliste enthalten nur Adressen der App", () => {
    for (const h of [...AREAS.map((a) => a.h), ...MORE.map((m) => m.h), ...FEATURES.flatMap((f) => (f.href ? [f.href] : []))]) expect(h.startsWith("/") && !h.startsWith("//"), h).toBe(true);
  });
  it("Titel aus dem Netz stehen nie als Name der Quelle im Bestätigungsdialog (keine vorgetäuschte Herkunft)", () => {
    const chat = readFileSync(join("app", "chat", "page.tsx"), "utf8");
    expect(chat).toMatch(/<ExtButton url=\{b\.url\}/);
    expect(chat).not.toMatch(/<ExtButton[^>]*\sname=/);
  });
  it("der Bestätigungsdialog ist die einzige Stelle mit einem Link nach außen und öffnet ihn ohne Rückverweis", () => {
    const ext = readFileSync(join("components", "Ext.tsx"), "utf8");
    expect(ext.match(/<a\b/g)).toHaveLength(1);
    expect(ext).toMatch(/<a className="btn" href=\{t\.url\} target="_blank" rel="noopener noreferrer"/);
    expect(ext).toMatch(/extTarget\(/);
  });
});
