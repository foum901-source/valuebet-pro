// Abläufe und Reaktionszeiten in der lokalen Gastvorschau (3100) und auf dem freigegebenen Testgerät (3101). Nur erfundene Testdaten, keine echte Datenbank.
// Start: tools/e2e/run.sh, dann  PLAYWRIGHT=<Pfad zu playwright> [CHROME=<Pfad zu Chrome>] node tools/e2e/flow.cjs   (Playwright ist bewusst keine Abhängigkeit der App)
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const launch = () => chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ["--no-sandbox", "--disable-background-networking", "--no-first-run"] });
const out = [], ok = (name, cond, extra = "") => out.push(`${cond ? "OK  " : "FEHL"} ${name}${extra ? " · " + extra : ""}`);
(async () => {
  const b = await launch();
  // ---------- Gast ----------
  let ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "Africa/Casablanca", locale: "de-DE" }), p = await ctx.newPage();
  const bad = [], api = [];
  p.on("response", (r) => { const u = r.url().replace("http://localhost:3100", ""); if (u.startsWith("/api/")) api.push(`${r.request().method()} ${u.split("?")[0]} ${r.status()}`); if (r.status() >= 400) bad.push(`${r.status()} ${u}`); });
  p.on("pageerror", (e) => bad.push("pageerror " + e.message));
  await p.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  // D01: vollständige Einträge vor dem Scrollen (ohne die untere Leiste)
  const full = await p.evaluate(() => { const tabs = document.querySelector(".v-tabs"), limit = tabs ? tabs.getBoundingClientRect().top : innerHeight; return [...document.querySelectorAll("li.er, .er")].filter((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= limit; }).length; });
  ok("D01 Handy 390×844: vollständige Einträge vor dem Scrollen ≥ 3", full >= 3, `${full} Einträge`);
  // V01: Reaktionszeit Sportfilter und Sortierung (Klick bis geänderte Liste im DOM), je 5 Messungen
  const time = async (sel, check) => { const t = []; for (let i = 0; i < 5; i++) { const ms = await p.evaluate(async ([s, c]) => { const el = [...document.querySelectorAll(s.split("|")[0])].find((x) => x.textContent.trim().startsWith(s.split("|")[1])); const t0 = performance.now(); el.click(); await new Promise((res) => { const f = () => (document.querySelector(c) ? res() : requestAnimationFrame(f)); f(); }); await new Promise((r) => requestAnimationFrame(() => r())); return performance.now() - t0; }, [sel, check]); t.push(ms); await p.waitForTimeout(120); const back = sel.includes("Liga") ? ".v-sw button|Uhrzeit" : sel.includes("Fußball") ? ".v-sp|Alle" : null; if (back) { await p.evaluate((s) => [...document.querySelectorAll(s.split("|")[0])].find((x) => x.textContent.trim().startsWith(s.split("|")[1])).click(), back); await p.waitForTimeout(120); } } return t; };
  const tSort = await time(".v-sw button|Liga", '.v-sw button.on[aria-pressed="true"]');
  const sortOk = await p.evaluate(() => [...document.querySelectorAll(".v-sw button")].some((x) => x.textContent.trim().startsWith("Uhrzeit") && x.classList.contains("on")));
  const tSport = await time(".v-sp|Fußball", ".v-sp.on");
  const med = (a) => [...a].sort((x, y) => x - y)[2];
  ok("V01 Sortierung Liga: Median unter 100 ms", med(tSort) < 100, `Median ${med(tSort).toFixed(0)} ms, Maximum ${Math.max(...tSort).toFixed(0)} ms (5 Messungen)`);
  ok("V01 Sportfilter Fußball: Median unter 100 ms", med(tSport) < 100, `Median ${med(tSport).toFixed(0)} ms, Maximum ${Math.max(...tSport).toFixed(0)} ms (5 Messungen)`);
  ok("V01 Sortierung springt nach dem Zurückstellen wieder auf Uhrzeit", sortOk);
  // V01: Sportfilter aktualisiert Titel/Anzahl/Liste gemeinsam; leerer Live-Filter nennt den nächsten bestätigten Start
  await p.evaluate(() => [...document.querySelectorAll(".v-sp")].find((x) => x.textContent.trim().startsWith("Boxen")).click()); await p.waitForTimeout(150);
  const boxTxt = await p.evaluate(() => document.querySelector(".wrap").innerText);
  ok("Sport ohne Datenquelle: nennt die fehlende Abdeckung statt einer leeren Liste", /Boxen/.test(boxTxt) && /(keine Datenquelle|noch nicht angebunden|Demo)/i.test(boxTxt));
  await p.evaluate(() => [...document.querySelectorAll(".v-sp")].find((x) => x.textContent.trim().startsWith("Alle")).click()); await p.waitForTimeout(150);
  // F01: Glocke allein erzeugt einen Eintrag ohne Tipp, bleibt nach Neuladen, Entfernen löscht keinen Stern
  const bell = p.locator('button[aria-label*="mit Glocke verfolgen"]').first(); const lab = await bell.getAttribute("aria-label"); await bell.click(); await p.waitForTimeout(200);
  await p.goto("http://localhost:3100/meine-tipps", { waitUntil: "networkidle" }); await p.waitForTimeout(300);
  let txt = await p.evaluate(() => document.querySelector(".wrap").innerText);
  ok("F01 Glocke allein: Eintrag in Meine Tipps mit „Nur Benachrichtigungen“", /Nur Benachrichtigungen/.test(txt), (lab || "").split(":")[0]);
  ok("F01 Hinweis „Auf diesem Gerät“ und „In der App gemerkt“", /Auf diesem Gerät/.test(txt) && /In der App gemerkt/.test(txt));
  await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(300);
  txt = await p.evaluate(() => document.querySelector(".wrap").innerText);
  ok("F01 Eintrag bleibt nach Neuladen", /Nur Benachrichtigungen/.test(txt));
  const cnt = async () => p.evaluate(() => [...document.querySelectorAll(".v-sw button")].map((x) => x.textContent.replace(/\s+/g, " ").trim()).join(" | "));
  ok("F01 Zähler: Alle 1, Getippt 0, Nur Glocke 1, Favoriten 0", /Alle 1 \| Getippt 0 \| Nur Glocke 1 \| Favoriten 0/.test(await cnt()), await cnt());
  await p.locator('.er button[aria-label*="als Favorit merken"]').first().click(); await p.waitForTimeout(150);
  await p.locator('.er button[aria-label*="Glocke aus"]').first().click(); await p.waitForTimeout(200);
  ok("F01 Glocke entfernen löscht den Stern nicht", /Alle 1 \| Getippt 0 \| Nur Glocke 0 \| Favoriten 1/.test(await cnt()), await cnt());
  await p.locator('.er button[aria-label*="Stern entfernen"]').first().click(); await p.waitForTimeout(200);
  txt = await p.evaluate(() => document.querySelector(".wrap").innerText);
  ok("Leerer Plan zeigt sofort die Auswahl kommender Events", /Dein Plan ist noch leer/.test(txt) && /Spiel auswählen/.test(txt) && (await p.locator(".er").count()) > 0, `${await p.locator(".er").count()} Events zur Auswahl`);
  // Gäste lösen keine gesperrten Abfragen aus
  for (const u of ["/", "/live", "/ligen", "/ligen/ger.1", "/nachrichten", "/analysen", "/community", "/profil", "/demo", "/demo/kampfabend", "/premium"]) { await p.goto("http://localhost:3100" + u, { waitUntil: "networkidle" }); }
  const gated = api.filter((a) => /\/api\/(tipp|glocke|ansicht|credits|chat|kommentar|abstimmung|zugang\/status|profil|rangliste)/.test(a));
  ok("Gast: keine Abfragen an gesperrte Schnittstellen", gated.length === 0, gated.length ? gated.slice(0, 5).join(", ") : `Schnittstellen im Gastlauf: ${[...new Set(api)].join(", ") || "keine"}`);
  ok("Gast: keine 4xx/5xx und keine Seitenfehler", bad.length === 0, bad.slice(0, 4).join(" | "));
  // Gast darf Werkzeuge mit Quoten nicht sehen
  const r1 = await p.goto("http://localhost:3100/analysen/werkzeuge", { waitUntil: "networkidle" });
  ok("Gast: Werkzeugseite mit Modellquoten bleibt gesperrt", /\/zugang/.test(p.url()) || (r1 && r1.status() >= 400), p.url().replace("http://localhost:3100", ""));
  // Pfadvarianten der Werkzeugseite, gesperrte Schnittstelle, Analyse nur vor dem Spiel, verlegtes Spiel nie "beendet"
  const variants = []; for (const u of ["/analysen/%77erkzeuge", "/analysen/Werkzeuge", "/analysen//werkzeuge", "/analysen/werkzeuge/", "/analysen/werkzeuge%2F"]) { const r = await p.request.get("http://localhost:3100" + u, { maxRedirects: 5 }); const body = await r.text(); if (r.status() === 200 && /Modellwerte und Scheine|faire Quote/.test(body)) variants.push(u); }
  ok("Gast: keine Schreibweise des Pfads öffnet die Werkzeugseite", variants.length === 0, variants.join(", "));
  const mineGuest = await p.request.get("http://localhost:3100/api/tipp?mine=1");
  ok("Gast: eigene Tipps sind ohne freigegebenes Gerät nicht abrufbar (401)", mineGuest.status() === 401, String(mineGuest.status()));
  await p.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  const liveHref = await p.evaluate(() => document.querySelector(".er.is-live a.er-a")?.getAttribute("href"));
  await p.goto("http://localhost:3100" + liveHref + "&tab=analyse", { waitUntil: "networkidle" });
  const anTxt = await p.evaluate(() => document.querySelector('[role="tabpanel"]:not([hidden])')?.innerText ?? "");
  ok("Laufendes Spiel: keine neu gerechnete Analyse, sondern der Hinweis", /Analyse gibt es nur vor dem Spiel/.test(anTxt) && !/laut Modell|Offenes Spiel|Einflussfaktoren/.test(anTxt), anTxt.replace(/\n/g, " ").slice(0, 90));
  await p.goto("http://localhost:3100/?s=fussball", { waitUntil: "networkidle" });
  const verlegt = await p.evaluate(() => { const row = [...document.querySelectorAll(".er")].find((r) => /Verlegt/.test(r.querySelector(".er-t")?.textContent ?? "")); const blk = row?.closest(".v-blk")?.querySelector(".v-blk-h")?.textContent ?? ""; return { da: !!row, block: blk, stand: !!row?.querySelector(".sc"), href: row?.querySelector("a.er-a")?.getAttribute("href") ?? "" }; });
  let vTxt = ""; if (verlegt.href) { await p.goto("http://localhost:3100" + verlegt.href, { waitUntil: "networkidle" }); vTxt = await p.evaluate(() => document.querySelector(".wrap").innerText); }
  ok("Verlegtes Spiel: eigener Block, kein Stand, im Match Center weder „Beendet“ noch Spielverlauf", verlegt.da && /Verlegt oder abgesagt/.test(verlegt.block) && !verlegt.stand && /Verlegt/.test(vTxt) && !/Beendet|Spielverlauf|Analyse gibt es nur/.test(vTxt.split("Kommentare")[0]) , JSON.stringify({ ...verlegt, href: undefined }));
  const homeTxt = await (await ctx.newPage()).goto("http://localhost:3100/").then((r) => r.text());
  ok("Freie Startseite ohne Quoten", !/Quote\b|faire Quote|Buchmacher/i.test(homeTxt.replace(/<script[\s\S]*?<\/script>/g, "")));
  await ctx.close();
  // ---------- D01 iPad quer: Auswahl bleibt bei Datenaktualisierung ----------
  ctx = await b.newContext({ viewport: { width: 1194, height: 834 }, timezoneId: "Africa/Casablanca", locale: "de-DE" }); p = await ctx.newPage();
  await p.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  const rows = p.locator(".er"); await rows.nth(2).locator("a, .er-a").first().click().catch(() => {}); await p.waitForTimeout(900);
  const selBefore = await p.evaluate(() => document.querySelector(".er.is-sel")?.innerText.split("\n").slice(0, 6).join(" ") ?? "");
  await p.waitForTimeout(17000); // mindestens eine Live-Abfrage (15 s)
  const selAfter = await p.evaluate(() => document.querySelector(".er.is-sel")?.innerText.split("\n").slice(0, 6).join(" ") ?? "");
  ok("D01 iPad: Auswahl bleibt über eine Datenaktualisierung erhalten", !!selBefore && selBefore === selAfter, selAfter.slice(0, 60));
  const lay = await p.evaluate(() => { const r = (s) => document.querySelector(s)?.getBoundingClientRect(); const rail = r(".v-rail"), list = r(".v-list"), pane = r(".v-pane"); return { rail: rail?.width, list: list?.width, pane: pane?.width }; });
  ok("D02 iPad quer: Leiste 88 px, Liste höchstens 400 px, Detail daneben", Math.round(lay.rail) === 88 && lay.list <= 400.5 && lay.pane > 500, JSON.stringify(lay));
// (Touchziele werden weiter unten auf mehreren Seiten und Größen geprüft)
  await ctx.close();
  // ---------- V03: Tabellenkopf bleibt beim Scrollen stehen, Vereinsname führt zum Profil ----------
  ctx = await b.newContext({ viewport: { width: 390, height: 420 }, timezoneId: "Africa/Casablanca", locale: "de-DE" }); p = await ctx.newPage();
  await p.goto("http://localhost:3100/ligen/ger.1?tab=tabelle", { waitUntil: "networkidle" });
  const headTop = async () => p.evaluate(() => document.querySelector(".tbl thead th").getBoundingClientRect().top);
  const before = await headTop(); await p.evaluate(() => { const t = document.querySelector(".tbl tbody tr:nth-child(4)"); window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - 10); }); await p.waitForTimeout(150);
  const after = await headTop(), row4 = await p.evaluate(() => document.querySelector(".tbl tbody tr:nth-child(4)").getBoundingClientRect().top);
  ok("V03 Tabellenkopf bleibt beim Scrollen sichtbar", before > 100 && after >= -0.5 && after <= 1 && row4 < 60, `vorher ${Math.round(before)} px, nach dem Scrollen ${Math.round(after)} px`);
  const cols = await p.evaluate(() => [...document.querySelectorAll(".tbl thead th")].filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.textContent.trim()).join(" "));
  ok("V03 Handy: Platz, Verein, Spiele, Differenz und Punkte bleiben", cols === "# Team Sp Diff Pkt", cols);
  await p.evaluate(() => window.scrollTo(0, 0)); await p.locator(".tbl a.tteam").first().click(); await p.waitForURL(/\/team\//, { timeout: 8000 }).catch(() => {}); await p.waitForLoadState("networkidle").catch(() => {}); await p.waitForSelector(".er", { timeout: 8000 }).catch(() => {});
  ok("V03 Tipp auf den Verein öffnet das Vereinsprofil", /\/team\/ger\.1\/\d+/.test(p.url()), p.url().replace("http://localhost:3100", ""));
  ok("V04 Vereinsprofil zeigt kommende Spiele mit Glocke", (await p.locator('.er button[aria-label*="Glocke"]').count()) > 0, `${await p.locator(".er").count()} Einträge`);
  // V04: 30-Tage-Liste ohne Weiterblättern, mit letztem Termin in den Daten
  await p.goto("http://localhost:3100/ligen/ger.1", { waitUntil: "networkidle" }); await p.waitForTimeout(400);
  const liga = await p.evaluate(() => ({ blocks: document.querySelectorAll(".v-blk").length, txt: document.querySelector(".wrap").innerText }));
  ok("V04 Ligaansicht: fortlaufende Liste nach Datum, Abschluss nennt den letzten Termin", liga.blocks >= 20 && /Spiele in den nächsten 30 Tagen\. Letzter Termin in den Daten:/.test(liga.txt) && !/Weiter|Nächste Woche|Mehr laden/.test(liga.txt), `${liga.blocks} Tagesblöcke`);
  await ctx.close();
  // ---------- V10: Touchziele auf allen Kernseiten, Handy und iPad, ohne Ausnahmen für Umschalter ----------
  const PAGES = ["/", "/live", "/ligen", "/ligen/ger.1", "/ligen/ger.1?tab=tabelle", "/team/ger.1/108", "/nachrichten", "/meine-tipps", "/analysen", "/community", "/profil", "/funktionen", "/demo", "/demo/kampfabend", "/demo/e/fb1"];
  const tooSmall = [];
  for (const [w, h] of [[390, 844], [1194, 834]]) {
    ctx = await b.newContext({ viewport: { width: w, height: h }, timezoneId: "Africa/Casablanca", locale: "de-DE" }); p = await ctx.newPage();
    for (const u of PAGES) {
      await p.goto("http://localhost:3100" + u, { waitUntil: "networkidle" });
      const bad = await p.evaluate(() => [...document.querySelectorAll("button, [role=tab], a.btn, a.pill, a.back, a.v-ri, .v-tabs a, a.v-ml, a.v-link, a.v-evlink, a.er-a, a.tteam, .v-blk-h a, .v-sw a, a.v-day, a.v-newsrow")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden" && (r.height < 43.5 || r.width < 43.5); }).map((e) => `${(e.className && String(e.className).split(" ")[0]) || e.tagName}"${(e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 14)}" ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`));
      for (const x of bad) tooSmall.push(`${w} ${u}: ${x}`);
    }
    await ctx.close();
  }
  ok(`V10 Touchziele mindestens 44 × 44 auf ${PAGES.length} Seiten, Handy und iPad quer, einschließlich Umschalter`, tooSmall.length === 0, [...new Set(tooSmall)].slice(0, 6).join(" | "));
  // ---------- Null, ein und vier Live-Events; Rücknavigation; Mehrfachtippen; langsame Verbindung ----------
  ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "Africa/Casablanca", locale: "de-DE" }); p = await ctx.newPage();
  const morgen = new Date(Date.now() + 86400e3).toLocaleDateString("sv-SE", { timeZone: "Africa/Casablanca" }).replaceAll("-", "");
  await p.goto(`http://localhost:3100/?d=${morgen}&v=live`, { waitUntil: "networkidle" });
  let t0 = await p.evaluate(() => document.querySelector(".wrap").innerText);
  ok("Null Live-Events: klare Meldung mit nächstem bestätigtem Start", /Gerade läuft nichts/.test(t0) && /Nächster bestätigter Start: .+ um \d\d:\d\d Uhr/.test(t0) && (await p.locator(".er").count()) === 0);
  await p.goto("http://localhost:3100/live?s=eishockey", { waitUntil: "networkidle" });
  ok("Ein Live-Event: genau eine laufende Zeile mit Drittel", (await p.locator(".er.is-live").count()) === 1 && /Drittel/.test(await p.locator(".er.is-live").first().innerText()), (await p.locator(".er.is-live").first().innerText()).replace(/\n/g, " ").slice(0, 60));
  // Rücknavigation erhält Sportart, Sortierung und Position
  await p.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  const clickTxt = (sel, txt) => p.evaluate(([s2, t2]) => [...document.querySelectorAll(s2)].find((x) => x.textContent.trim().startsWith(t2)).click(), [sel, txt]);
  await clickTxt(".v-sp", "Fußball"); await clickTxt(".v-sw button", "Liga"); await p.waitForTimeout(200);
  await p.evaluate(() => window.scrollTo(0, 900)); await p.waitForTimeout(250);
  const yBefore = await p.evaluate(() => window.scrollY);
  await p.evaluate(() => { const r = [...document.querySelectorAll("a.er-a")].find((e) => { const b2 = e.getBoundingClientRect(); return b2.top > 80 && b2.bottom < innerHeight - 120; }); r.click(); });
  await p.waitForURL(/\/spiel\//, { timeout: 10000 }); await p.waitForLoadState("networkidle");
  await p.goBack(); await p.waitForURL((u) => u.pathname === "/", { timeout: 10000 }); await p.waitForTimeout(900);
  const back = await p.evaluate(() => ({ q: location.search, sport: document.querySelector(".v-sp.on")?.textContent.trim(), sort: [...document.querySelectorAll(".v-sw button.on")].map((x) => x.textContent.trim()).join("|"), y: window.scrollY }));
  ok("Zurück erhält Sportart, Sortierung und Position", /s=fussball/.test(back.q) && /g=liga/.test(back.q) && back.sport === "Fußball" && /Liga/.test(back.sort) && Math.abs(back.y - yBefore) < 200, `${back.q} · Position ${Math.round(yBefore)} → ${Math.round(back.y)} px`);
  // Mehrfaches Antippen: zweimal Glocke = aus, Filter sechsmal = Ausgangszustand
  await p.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  const firstBell = p.locator(".er .ib").filter({ has: p.locator("svg") }).last(); // irgendeine Glocke genügt nicht: gezielt die erste Zeile
  const bell1 = p.locator(".er").first().locator('button[aria-label*="Glocke"]');
  await bell1.click(); await bell1.click(); await p.waitForTimeout(250);
  for (let i = 0; i < 6; i++) await clickTxt(".v-sw button", i % 2 ? "Uhrzeit" : "Liga");
  await p.waitForTimeout(200);
  const multi = await p.evaluate(() => ({ pressed: document.querySelector(".er button[aria-label*='Glocke']").getAttribute("aria-pressed"), sort: [...document.querySelectorAll(".v-sw button.on")].map((x) => x.textContent.trim()).join("|"), track: Object.keys(JSON.parse(localStorage.getItem("tp_track") || "{}")).length }));
  ok("Mehrfaches Antippen: Glocke zweimal ist wieder aus, kein Eintrag bleibt zurück, Sortierung stimmt", multi.pressed === "false" && multi.track === 0 && /Uhrzeit/.test(multi.sort), JSON.stringify(multi));
  // Spoiler-Schutz: Stände verdeckt, "Stände zeigen" deckt auf, nach Seitenwechsel wieder verdeckt
  await p.evaluate(() => localStorage.setItem("tp_spoiler", "1")); await p.reload({ waitUntil: "networkidle" });
  const blur = () => p.evaluate(() => { const e = document.querySelector(".er-s .sc"); return e ? getComputedStyle(e).filter : "kein Stand"; });
  const b1 = await blur(); await p.locator(".sp-btn").click(); await p.waitForTimeout(100); const b2 = await blur();
  await p.goto("http://localhost:3100/live", { waitUntil: "networkidle" }); const b3 = await blur();
  ok("Spoiler-Schutz: Stände verdeckt, auf Wunsch sichtbar, nach Seitenwechsel wieder verdeckt", /blur/.test(b1) && b2 === "none" && /blur/.test(b3), `${b1} → ${b2} → ${b3}`);
  await p.evaluate(() => localStorage.removeItem("tp_spoiler"));
  // Demo-Hinweis bleibt beim Scrollen sichtbar
  await p.goto("http://localhost:3100/demo", { waitUntil: "networkidle" }); await p.evaluate(() => window.scrollTo(0, 1400)); await p.waitForTimeout(200);
  const demoTop = await p.evaluate(() => { const r = document.querySelector(".v-demo").getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; });
  ok("Demo-Hinweis „Demo · Beispieldaten“ bleibt beim Scrollen sichtbar", demoTop[0] >= 0 && demoTop[1] < 120, `oben ${demoTop[0]} px`);
  // Menü als Dialog: Fokus hinein, Escape schließt, Fokus zurück; Reiter mit Pfeiltasten
  await p.goto("http://localhost:3100/demo/e/fb1", { waitUntil: "networkidle" });
  await p.locator("button.menu").first().click(); await p.waitForTimeout(150);
  const f1 = await p.evaluate(() => document.activeElement?.getAttribute("aria-label")); await p.keyboard.press("Escape"); await p.waitForTimeout(150);
  const f2 = await p.evaluate(() => [document.querySelector(".v-sheet") ? "offen" : "zu", document.activeElement?.getAttribute("aria-label")].join(" / "));
  ok("Menü: Fokus geht hinein, Escape schließt, Fokus kehrt zum Menüknopf zurück", f1 === "Menü schließen" && f2 === "zu / Menü öffnen", `${f1} → ${f2}`);
  await p.locator('[role="tab"]').first().focus(); await p.keyboard.press("ArrowRight"); await p.waitForTimeout(100);
  const tabNow = await p.evaluate(() => [document.querySelector('[role="tab"][aria-selected="true"]').textContent, document.activeElement.textContent, [...document.querySelectorAll('[role="tabpanel"]')].filter((x) => !x.hidden).length].join(" / "));
  ok("Reiter: Pfeiltaste wechselt Reiter und Inhalt", /^Statistik \/ Statistik \/ 1$/.test(tabNow), tabNow);
  await ctx.close();
  // iPad: vier Felder parallel, Tauschfrage beim fünften, Auswahl übersteht Neuladen; schnelle Wechsel bei langsamer Verbindung
  ctx = await b.newContext({ viewport: { width: 1194, height: 834 }, timezoneId: "Africa/Casablanca", locale: "de-DE" }); p = await ctx.newPage();
  await p.goto("http://localhost:3100/live", { waitUntil: "networkidle" });
  await p.locator("button:has-text('Parallel verfolgen')").click(); await p.waitForTimeout(200);
  for (const i of [1, 2, 3]) { await p.locator("a.er-a").nth(i).click(); await p.waitForTimeout(150); }
  const four = await p.locator(".v-mv .vh").count();
  await p.locator("a.er-a").nth(5).click(); await p.waitForTimeout(200);
  const ask5 = /Vier Felder sind belegt/.test(await p.locator(".v-pane").innerText());
  await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(300);
  ok("Vier Live-Events parallel, Tauschfrage beim fünften, Auswahl übersteht Neuladen", four === 4 && ask5 && (await p.locator(".v-mv .vh").count()) === 4 && /mv=/.test(p.url()), `${four} Felder, Adresse ${p.url().split("?")[1]?.slice(0, 40)}…`);
  await p.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  const cdp = await ctx.newCDPSession(p); await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 900, downloadThroughput: 60 * 1024, uploadThroughput: 30 * 1024 });
  for (const i of [2, 4, 6]) await p.locator("a.er-a").nth(i).click({ noWaitAfter: true });
  const instant = await p.evaluate(() => { const sel = document.querySelector(".er.is-sel"), head = document.querySelector(".v-pane .vh"); return !!sel && !!head && head.getAttribute("aria-label").startsWith(sel.querySelector(".nm").textContent); });
  await p.waitForFunction(() => !document.querySelector(".v-pane .v-skel"), null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(600);
  const slow = await p.evaluate(() => { const sel = document.querySelector(".er.is-sel"), id = sel?.getAttribute("data-id"), want = [...document.querySelectorAll(".er")][6]?.getAttribute("data-id"), head = document.querySelector(".v-pane .vh")?.getAttribute("aria-label") ?? ""; return { ok: id === want && new URLSearchParams(location.search).get("e") === want && head.startsWith(sel.querySelector(".nm").textContent) && !document.querySelector(".v-pane .v-skel"), id, want, e: new URLSearchParams(location.search).get("e") }; });
  ok("Langsame Verbindung, drei schnelle Wechsel: Kopf sofort, am Ende zeigt das Detail die letzte Auswahl", instant && slow.ok, JSON.stringify(slow));
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  // Offline: Seite bleibt bedienbar, nach drei Minuten ohne frischen Stand steht "verzögert" (nur mit E2E_OFFLINE=1, dauert gut drei Minuten)
  if (process.env.E2E_OFFLINE === "1") {
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await ctx.setOffline(true); await p.waitForTimeout(200000);
    const off = await p.evaluate(() => ({ stale: document.querySelectorAll(".er.is-stale").length, live: document.querySelectorAll(".er.is-live").length, txt: document.querySelector(".er.is-stale .er-t")?.innerText.replace(/\n/g, " ") ?? "", head: document.querySelector(".v-pane .vh")?.innerText.includes("Daten verzögert") }));
    await clickTxt(".v-sw button", "Liga"); const still = await p.evaluate(() => [...document.querySelectorAll(".v-sw button.on")].some((x) => x.textContent.trim().startsWith("Liga")));
    ok("Offline: kein Absturz, Filter bleiben bedienbar, laufende Spiele tragen nach drei Minuten „verzögert“", errs.length === 0 && still && off.live > 0 && off.stale === off.live && /verzögert/.test(off.txt) && off.head === true, JSON.stringify(off));
    await ctx.setOffline(false);
  }
  await ctx.close();
  // ---------- Freigegebenes Testgerät: Tipp + Glocke gegen die Test-Datenbank ----------
  ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "Africa/Casablanca", locale: "de-DE" }); await ctx.addCookies([{ name: "tp_dev", value: "ab".repeat(32), url: "http://localhost:3101" }]); p = await ctx.newPage();
  const hapi = []; p.on("response", (r) => { const u = r.url().replace("http://localhost:3101", ""); if (u.startsWith("/api/")) hapi.push(`${r.request().method()} ${u.split("?")[0]} ${r.status()}`); });
  await p.goto("http://localhost:3101/meine-tipps", { waitUntil: "networkidle" }); await p.waitForTimeout(400);
  // Glocke an mehreren kommenden Events (darunter Eishockey und Basketball, für die es keinen Tipp gibt)
  for (let i = 0; i < 14; i++) { if (i > 2 && (await p.locator('.er button[aria-label*="Tipp abgeben"]').count())) break; const bl = p.locator('.er button[aria-label*="mit Glocke verfolgen"]').first(); if (!(await bl.count())) break; await bl.click(); await p.waitForTimeout(250); if (i === 0) await p.locator("button:has-text('Weiteres Spiel auswählen')").click().catch(() => {}); await p.waitForTimeout(150); }
  const offered = await p.evaluate(() => [...document.querySelectorAll('.er')].map((r) => ({ t: r.innerText.replace(/\n/g, " "), tip: !!r.querySelector('button[aria-label*="Tipp abgeben"]') })).filter((r) => /Nur Benachrichtigungen/.test(r.t)));
  const us = offered.filter((r) => /NHL|NBA/.test(r.t));
  ok("Tipp wird nur angeboten, wo er angenommen wird (nicht bei Eishockey und Basketball)", us.length > 0 && us.every((r) => !r.tip) && offered.some((r) => r.tip), `${offered.length} Einträge, davon ${us.length} NHL/NBA ohne Tipp-Knopf, ${offered.filter((r) => r.tip).length} mit Tipp-Knopf`);
  const tip = p.locator('.er button[aria-label*="Tipp abgeben"]').first(); const hasTip = await tip.count();
  if (hasTip) { await tip.click(); await p.waitForTimeout(200); await p.locator('[role="dialog"] .v-sw button').first().click(); await p.locator('[role="dialog"] .btn:not(.ghost)').click(); await p.waitForTimeout(800); }
  txt = await p.evaluate(() => document.querySelector(".wrap").innerText);
  const mine = await p.request.get("http://localhost:3101/api/tipp?mine=1"), mineJson = await mine.json().catch(() => ({}));
  ok("Testgerät: eigene Tipps abrufbar, der abgegebene Tipp steht darin", mine.status() === 200 && Array.isArray(mineJson.tips) && mineJson.tips.length >= 1, `${mine.status()}, ${Array.isArray(mineJson.tips) ? mineJson.tips.length : "?"} Tipp(s)`);
  ok("Testgerät: Glocke meldet die Erinnerung am Server an", hapi.some((a) => /POST \/api\/glocke 20\d/.test(a)), hapi.filter((a) => /glocke/.test(a)).join(", "));
  ok("Testgerät: Tipp wird gespeichert und steht mit Glocke im Plan", hapi.some((a) => /POST \/api\/tipp 20\d/.test(a)) && /Tipp: Sieg/.test(txt), hapi.filter((a) => /tipp/.test(a)).join(", "));
  await ctx.close(); await b.close();
  console.log(out.join("\n"));
})().catch((e) => { console.log(out.join("\n")); console.log("ABBRUCH", e.message.slice(0, 300)); process.exit(1); });
