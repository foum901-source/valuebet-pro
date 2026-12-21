// Abläufe und Reaktionszeiten in der lokalen Gastvorschau (3100) und auf dem freigegebenen Testgerät (3101). Nur erfundene Testdaten, keine echte Datenbank.
// Start: tools/e2e/run.sh, dann  PLAYWRIGHT=<Pfad zu playwright> [CHROME=<Pfad zu Chrome>] node tools/e2e/flow.cjs   (Playwright ist bewusst keine Abhängigkeit der App)
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
// Der Testbrowser hat keinen Weg nach außen: Alles außer localhost ginge über einen Proxy, den es nicht gibt (Port 9). So erreicht kein Lauf eine echte Seite, auch nicht über ein neu geöffnetes Fenster.
const launch = () => chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ["--no-sandbox", "--disable-background-networking", "--disable-component-update", "--no-first-run", "--proxy-server=http://127.0.0.1:9"] });
const out = [], ok = (name, cond, extra = "") => out.push(`${cond ? "OK  " : "FEHL"} ${name}${extra ? " · " + extra : ""}`);
(async () => {
  const b = await launch();
  // Die Abfrage der Sportarten beim ersten Öffnen hat einen eigenen Prüfblock (V6.1). Alle anderen Abläufe starten mit "alle Sportarten gewählt"; fresh: true lässt den Cookie weg.
  const rawCtx = b.newContext.bind(b);
  // Fremde Adressen (Bilder der Testmeldungen, Ziele externer Verweise) werden nie wirklich aufgerufen, sondern lokal mit einer leeren Antwort bedient.
  b.newContext = async ({ fresh, sports, ...o } = {}) => { const c = await rawCtx(o); await c.route((u) => !/^http:\/\/localhost[:/]/.test(u.href), (r) => r.fulfill({ status: 200, contentType: "text/html", body: "" })); if (!fresh) await c.addCookies([{ name: "tp_sports", value: sports || "alle", domain: "localhost", path: "/" }]); return c; };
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
  await p.evaluate(() => [...document.querySelectorAll(".v-sp")].find((x) => x.textContent.trim().startsWith("E-Sport")).click()); await p.waitForTimeout(150);
  const boxTxt = await p.evaluate(() => document.querySelector(".wrap").innerText);
  ok("Sport ohne Datenquelle: nennt die fehlende Abdeckung statt einer leeren Liste", /E-Sport/.test(boxTxt) && /(keine Datenquelle|noch nicht angebunden|Demo)/i.test(boxTxt));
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
  const gated = api.filter((a) => /\/api\/(tipp|glocke|ansicht|auswahl|credits|chat|kommentar|abstimmung|zugang\/status|profil|rangliste)/.test(a));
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
  // ---------- V6.2 Punkt 1: iPad quer ohne rechte Detailansicht. Die Übersicht hat die ganze Fläche, mehrere Spalten, Antippen öffnet das Match Center ----------
  ctx = await b.newContext({ viewport: { width: 1194, height: 834 }, timezoneId: "Africa/Casablanca", locale: "de-DE" }); p = await ctx.newPage();
  await p.goto("http://localhost:3100/", { waitUntil: "networkidle" }); await p.waitForTimeout(400);
  const lay = await p.evaluate(() => { const r = (s) => document.querySelector(s)?.getBoundingClientRect(); const rail = r(".v-rail"), list = r(".v-list"); const cols = new Set([...document.querySelectorAll(".v-rows > .v-blk")].map((x) => Math.round(x.getBoundingClientRect().left))).size;
    const full = [...document.querySelectorAll("li.er")].filter((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }).length; return { rail: Math.round(rail?.width ?? 0), list: Math.round(list?.width ?? 0), pane: document.querySelectorAll(".v-pane").length, cols, full }; });
  ok("V6.2 iPad quer: keine Detailansicht daneben, Übersicht über die ganze Fläche in mindestens zwei Spalten", lay.rail === 88 && lay.pane === 0 && lay.list >= 1194 - 88 - 2 && lay.cols >= 2, JSON.stringify(lay));
  ok("V6.2 iPad quer: deutlich mehr Begegnungen auf dem ersten Bildschirm (vorher 3 vollständig, jetzt mindestens doppelt so viele)", lay.full >= 6, `${lay.full} vollständig sichtbar`);
  await p.locator("li.er a.er-a").nth(2).click(); await p.waitForURL(/\/spiel\//, { timeout: 5000 }).catch(() => {});
  ok("V6.2 iPad quer: Antippen einer Begegnung öffnet das Match Center", /\/spiel\//.test(p.url()), p.url().replace("http://localhost:3100", ""));
  await p.goto("http://localhost:3100/?e=" + encodeURIComponent(await p.evaluate(() => decodeURIComponent(location.pathname.split("/spiel/")[1] || ""))), { waitUntil: "networkidle" });
  ok("V6.2 Ältere Links mit geöffnetem Event führen direkt ins Match Center", /\/spiel\//.test(p.url()), p.url().replace("http://localhost:3100", "").slice(0, 60));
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
  ok("V04 Ligaansicht: fortlaufende Liste nach Datum, Abschluss nennt den letzten Termin", liga.blocks >= 20 && /(Spiele|Termine) in den nächsten 30 Tagen\. Letzter Termin in den Daten:/.test(liga.txt) && !/Weiter|Nächste Woche|Mehr laden/.test(liga.txt), `${liga.blocks} Tagesblöcke`);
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
  ok("V6.2 Live auf dem iPad: keine Detailansicht, solange niemand „Parallel verfolgen“ wählt", (await p.locator(".v-pane").count()) === 0);
  await p.locator('button[aria-label="Bis zu vier Events parallel verfolgen"]').click(); await p.waitForTimeout(200);
  for (const i of [0, 1, 2, 3]) { await p.locator("a.er-a").nth(i).click(); await p.waitForTimeout(150); }
  const four = await p.locator(".v-mv .vh").count();
  await p.locator("a.er-a").nth(5).click(); await p.waitForTimeout(200);
  const ask5 = /Vier Felder sind belegt/.test(await p.locator(".v-pane").innerText());
  await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(300);
  ok("Vier Live-Events parallel, Tauschfrage beim fünften, Auswahl übersteht Neuladen", four === 4 && ask5 && (await p.locator(".v-mv .vh").count()) === 4 && /mv=/.test(p.url()), `${four} Felder, Adresse ${p.url().split("?")[1]?.slice(0, 40)}…`);
  await p.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  const cdp = await ctx.newCDPSession(p); await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 900, downloadThroughput: 60 * 1024, uploadThroughput: 30 * 1024 });
  const tSlow = Date.now(); await p.locator("li.er a.er-a").nth(4).click({ noWaitAfter: true }); await p.waitForTimeout(400);
  const fb = await p.evaluate(() => ({ url: location.pathname, bar: document.querySelectorAll(".er-a .v-pend").length }));
  const arrived = await p.waitForURL(/\/spiel\//, { timeout: 30000 }).then(() => true).catch(() => false);
  ok("Langsame Verbindung: Der angetippte Eintrag zeigt sofort Rückmeldung, danach öffnet das Match Center", fb.url === "/" && fb.bar === 1 && arrived, `${JSON.stringify(fb)}, angekommen nach ${Math.round((Date.now() - tSlow) / 100) / 10} s`);
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await p.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  // Offline: Seite bleibt bedienbar, nach drei Minuten ohne frischen Stand steht "verzögert" (nur mit E2E_OFFLINE=1, dauert gut drei Minuten)
  if (process.env.E2E_OFFLINE === "1") {
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await ctx.setOffline(true); await p.waitForTimeout(200000);
    const off = await p.evaluate(() => ({ stale: document.querySelectorAll(".er.is-stale").length, live: document.querySelectorAll(".er.is-live").length, txt: document.querySelector(".er.is-stale .er-t")?.innerText.replace(/\n/g, " ") ?? "", head: !!document.querySelector(".v-refresh") }));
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
  // V6.2 Schnelltipp: höchstens zwei bewusste Berührungen. 1. Tipp-Knopf, 2. Ausgang wählen: gespeichert, ohne weiteres „Bestätigen“.
  let touches = 0;
  if (hasTip) { await tip.click(); touches++; await p.waitForTimeout(200); await p.locator('[data-dialog="tipp"] .v-qt button').first().click(); touches++; await p.waitForTimeout(900); }
  ok("V6.2 Schnelltipp in zwei Berührungen gespeichert, Dialog schließt sich", touches === 2 && (await p.locator('[data-dialog="tipp"]').count()) === 0 && hapi.some((a) => /POST \/api\/tipp 20\d/.test(a)), `${touches} Berührungen`);
  txt = await p.evaluate(() => document.querySelector(".wrap").innerText);
  const mine = await p.request.get("http://localhost:3101/api/tipp?mine=1"), mineJson = await mine.json().catch(() => ({}));
  ok("Testgerät: eigene Tipps abrufbar, der abgegebene Tipp steht darin", mine.status() === 200 && Array.isArray(mineJson.tips) && mineJson.tips.length >= 1, `${mine.status()}, ${Array.isArray(mineJson.tips) ? mineJson.tips.length : "?"} Tipp(s)`);
  ok("Testgerät: Glocke meldet die Erinnerung am Server an", hapi.some((a) => /POST \/api\/glocke 20\d/.test(a)), hapi.filter((a) => /glocke/.test(a)).join(", "));
  ok("Testgerät: Tipp wird gespeichert und steht mit Glocke im Plan", hapi.some((a) => /POST \/api\/tipp 20\d/.test(a)) && /Tipp: Sieg/.test(txt), hapi.filter((a) => /tipp/.test(a)).join(", "));
  await ctx.close();
  // ---------- V6.1: persönliche Sportauswahl (R13), Nachrichten zuerst in der App und fremde Seiten nur nach Bestätigung (R09) ----------
  const G = "http://localhost:3100", VP6 = { viewport: { width: 390, height: 844 }, timezoneId: "Africa/Casablanca", locale: "de-DE" };
  const txtOf = () => p.evaluate(() => document.querySelector(".wrap").innerText);
  const chipsOf = () => p.evaluate(() => [...document.querySelectorAll(".v-sports .v-sp")].map((x) => x.textContent.trim()));
  const rowSports = () => p.evaluate(() => [...new Set([...document.querySelectorAll("li.er")].map((e) => e.dataset.sport))].sort().join(","));
  const cookie6 = async () => (await ctx.cookies(G)).find((x) => x.name === "tp_sports")?.value;
  // (1) Erstes Öffnen: Abfrage, Auswahl, Wirkung in der ganzen App
  ctx = await b.newContext({ fresh: true, ...VP6 }); p = await ctx.newPage();
  const errs6 = [], api6 = []; p.on("pageerror", (e) => errs6.push("pageerror " + e.message)); p.on("response", (r) => { if (r.status() >= 400 && r.url().startsWith(G)) errs6.push(`${r.status()} ${r.url().replace(G, "")}`); if (r.url().startsWith(G + "/api/")) api6.push(`${r.request().method()} ${r.url().replace(G, "").split("?")[0]}`); });
  await p.goto(G + "/", { waitUntil: "networkidle" });
  let dlg = p.locator('[data-dialog="sportarten"]');
  ok("R13 Erstes Öffnen: Abfrage der Sportarten erscheint, vorausgewählt ist „Alle Sportarten“", (await dlg.count()) === 1 && (await dlg.locator('.v-pk.all[aria-pressed="true"]').count()) === 1 && /Welche Sportarten/.test(await dlg.innerText()));
  ok("R13 Der Fokus liegt im Dialog", await p.evaluate(() => !!document.activeElement?.closest('[data-dialog="sportarten"]')));
  await dlg.locator('.v-pk[data-sport="fussball"]').click(); await dlg.locator('.v-pk[data-sport="eishockey"]').click();
  const pressed = await dlg.locator('.v-pk[aria-pressed="true"]').evaluateAll((els) => els.map((e) => e.dataset.sport || "alle").join(","));
  ok("R13 Ein Tipp wählt eine Sportart, ein zweiter fügt eine hinzu", pressed === "fussball,eishockey", pressed);
  await dlg.locator(".btn:not(.ghost)").click(); await p.waitForTimeout(600);
  ok("R13 Die Auswahl steht nur auf dem Gerät (Cookie tp_sports)", (await cookie6()) === "fussball.eishockey", String(await cookie6()));
  let chips = await chipsOf();
  ok("R13 Heute: Sportleiste zeigt „Meine“, „Alle“ und nur die eigenen Sportarten", chips.join("|") === "Auswahl|Meine|Alle|Fußball|Eishockey", chips.join("|"));
  ok("R13 Heute: Liste enthält nur Events der eigenen Sportarten", (await rowSports()) === "eishockey,fussball" && /Meine Sportarten ·/.test(await txtOf()), await rowSports());
  await clickTxt(".v-sp", "Alle"); await p.waitForTimeout(250); chips = await chipsOf();
  ok("R13 Schalter „Alle“ zeigt sofort alle Sportarten, ändert die Auswahl nicht und steht in der Adresse", (await rowSports()) === "basketball,eishockey,fussball,mma,tennis" && chips.length === 10 && (await cookie6()) === "fussball.eishockey" && /[?&]alle=1/.test(p.url()), `${chips.length} Einträge, ${p.url().replace(G, "")}`);
  await p.reload({ waitUntil: "networkidle" });
  ok("R13 Der Schalter bleibt nach dem Neuladen", (await rowSports()) === "basketball,eishockey,fussball,mma,tennis", await rowSports());
  // Gemerktes aus einer nicht gewählten Sportart bleibt sichtbar
  await p.locator('li.er[data-sport="basketball"] button[aria-label*="mit Glocke verfolgen"]').first().click(); await p.waitForTimeout(200);
  await clickTxt(".v-sp", "Meine"); await p.waitForTimeout(250);
  const kept = await p.locator('li.er[data-sport="basketball"]').count();
  ok("R13 „Meine“ zeigt wieder die eigenen Sportarten, dazu das selbst Gemerkte aus einer anderen", (await rowSports()) === "basketball,eishockey,fussball" && kept === 1 && !/alle=1/.test(p.url()), `${kept} gemerktes Basketballspiel`);
  await clickTxt(".v-sw button", "Favoriten"); await p.waitForTimeout(250);
  ok("R13 Favoriten gelten über alle Sportarten", (await rowSports()) === "basketball" && /Favoriten aus allen Sportarten/.test(await txtOf()), await rowSports());
  await p.locator('li.er[data-sport="basketball"] button[aria-label*="Glocke aus"]').first().click(); await p.waitForTimeout(200);
  await clickTxt(".v-sw button", "Alle"); await p.waitForTimeout(200);
  ok("R13 Ohne Merker steht das Spiel der anderen Sportart nicht mehr in „Meine“", (await rowSports()) === "eishockey,fussball", await rowSports());
  await p.goto(G + "/?s=basketball", { waitUntil: "networkidle" });
  ok("R13 Direktlink auf eine nicht gewählte Sportart funktioniert (jede Sportart bleibt erreichbar)", (await rowSports()) === "basketball" && (await p.evaluate(() => document.querySelector(".v-sp.on")?.textContent.trim())) === "Basketball");
  await p.goto(G + "/live", { waitUntil: "networkidle" });
  ok("R13 Live folgt der Auswahl", (await rowSports()) === "eishockey,fussball" && (await chipsOf()).join("|") === "Auswahl|Meine|Alle|Fußball|Eishockey", await rowSports());
  await p.goto(G + "/ligen", { waitUntil: "networkidle" }); let t6 = await txtOf();
  ok("R13 Ligen: nur die eigenen Sportarten, dazu der Weg zu allen", /Bundesliga/.test(t6) && /NHL/.test(t6) && !/NBA/.test(t6) && !/Tennis/.test(t6) && /Alle Sportarten zeigen \(5 weitere\)/.test(t6));
  await p.goto(G + "/ligen?alle=1", { waitUntil: "networkidle" }); t6 = await txtOf();
  ok("R13 Ligen mit Schalter: alle Sportarten", /NBA/.test(t6) && /Tennis/.test(t6) && /Nur meine/.test(t6));
  await p.goto(G + "/nachrichten", { waitUntil: "networkidle" }); chips = await chipsOf();
  ok("R13 Nachrichten: Sportleiste mit den eigenen Sportarten und dem Schalter", chips.join("|") === "Auswahl|Fußball|Eishockey|Alle", chips.join("|"));
  await p.goto(G + "/nachrichten?s=eishockey", { waitUntil: "networkidle" }); t6 = await txtOf();
  const fremd6 = await p.locator(".v-nlist").innerText();
  ok("R13 Nachrichten Eishockey: eigene Meldungen mit benannter Quelle, keine Fußballmeldung", /Eisbären Musterstadt/.test(fremd6) && /Testquelle 3/.test(fremd6) && !/Testquelle [12]/.test(t6), fremd6.slice(0, 60));
  const redak6 = await p.locator(".v-redak").innerText().catch(() => "");
  ok("V6.2 Eigene Redaktion bei nur Eishockey: nur Eishockey, kein Fußball", /Aus unserer Redaktion/.test(redak6) && /NHL/.test(redak6) && !/Bundesliga|Premier League|Fußball/.test(redak6), redak6.slice(0, 80).replace(/\n/g, " "));
  // (2) R09: Meldung öffnet in der App, Quelle und Datenstand sichtbar, fremde Seite nur nach Bestätigung
  await p.goto(G + "/nachrichten", { waitUntil: "networkidle" });
  const pagesBefore = ctx.pages().length;
  await p.locator(".v-nlist a.v-newsrow").first().click(); await p.waitForURL(/[?&]m=[0-9a-z]{12}/); await p.waitForTimeout(350); t6 = await txtOf();
  ok("R09 Eine Meldung öffnet in der App (Adresse der App, kein neues Fenster)", p.url().startsWith(G + "/nachrichten?") && ctx.pages().length === pagesBefore, p.url().replace(G, ""));
  ok("R09 Die Leseansicht zeigt Quelle, Zeitpunkt und Datenstand", /Quelle: Testquelle \d \(lokal\)/.test(t6) && /Veröffentlicht .*Uhr/.test(t6) && /Abgerufen \d\d:\d\d Uhr/.test(t6));
  ok("R09 Schmal ersetzt die Meldung die Liste, „Alle Meldungen“ führt zurück", !(await p.locator(".v-nlist").isVisible()) && (await p.locator(".v-read .bk").isVisible()) && (await p.evaluate(() => window.scrollY)) === 0);
  const popups = []; ctx.on("page", (pg) => popups.push(pg));
  const gate = p.locator('[data-dialog="extern"]');
  await p.locator(".v-read [data-ext]").click(); await p.waitForTimeout(250);
  ok("R09 „Ganzen Artikel lesen“ öffnet zuerst die Bestätigung und nennt das Ziel", (await gate.count()) === 1 && /Du verlässt die App/.test(await gate.innerText()) && /quelle-(eins|zwei)\.example/.test(await gate.innerText()) && popups.length === 0);
  await gate.locator("button.btn.ghost").click(); await p.waitForTimeout(300);
  ok("R09 „In der App bleiben“ öffnet nichts", popups.length === 0 && (await gate.count()) === 0 && p.url().startsWith(G));
  await p.locator(".v-read [data-ext]").click(); await p.waitForTimeout(150); await p.keyboard.press("Escape"); await p.waitForTimeout(250);
  ok("R09 Escape schließt die Bestätigung, ohne etwas zu öffnen", popups.length === 0 && (await gate.count()) === 0);
  await p.locator(".v-read [data-ext]").click(); await p.waitForTimeout(150);
  const [pop] = await Promise.all([ctx.waitForEvent("page", { timeout: 5000 }).catch(() => null), gate.locator("[data-ext-go]").click()]);
  await p.waitForTimeout(400);
  ok("R09 Erst „Seite öffnen“ öffnet die fremde Seite, und zwar in einem neuen Fenster", !!pop && /^https:\/\/www\.quelle-(eins|zwei)\.example\//.test(pop.url()) && p.url().startsWith(G) && (await gate.count()) === 0, pop ? pop.url() : "kein Fenster");
  ok("R09 Das neue Fenster hat keinen Zugriff auf die App", !!pop && (await pop.evaluate(() => window.opener === null).catch(() => false)));
  if (pop) await pop.close();
  await p.bringToFront(); await p.locator(".v-read .bk").click(); await p.waitForURL((u) => !/[?&]m=/.test(u.toString()), { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(250);
  ok("R09 „Alle Meldungen“ zeigt wieder die Liste", (await p.locator(".v-nlist").isVisible()) && !/[?&]m=/.test(p.url()), p.url().replace(G, ""));
  await p.goto(G + "/", { waitUntil: "networkidle" });
  const stripHref = await p.locator('section[aria-label="Nachrichten"] a.v-newsrow').first().getAttribute("href").catch(() => "");
  ok("R09 Meldungen in Heute führen in die App und nennen den Abruf", /^\/nachrichten\?s=fussball&m=[0-9a-z]{12}$/.test(stripHref || "") && /Abgerufen \d\d:\d\d Uhr/.test(await p.locator('section[aria-label="Nachrichten"]').evaluate((e) => e.textContent).catch(() => "")), String(stripHref));
  const ext = [], EXT_PAGES = ["/", "/live", "/ligen", "/ligen/ger.1", "/nachrichten", "/nachrichten?s=eishockey", "/meine-tipps", "/analysen", "/community", "/profil", "/premium", "/funktionen", "/demo", "/demo/kampfabend", "/rechtliches", "/news"];
  for (const u of EXT_PAGES) {
    await p.goto(G + u, { waitUntil: "networkidle" });
    const n = await p.evaluate((o) => [...document.querySelectorAll("a[href], area[href], form[action]")].filter((a) => { try { return new URL(a.getAttribute("href") ?? a.getAttribute("action"), location.href).origin !== o; } catch { return true; } }).map((a) => a.getAttribute("href") ?? a.getAttribute("action")), G);
    if (n.length) ext.push(`${u}: ${n.slice(0, 2).join(", ")}`);
  }
  ok("R09 Keine Seite der App enthält einen direkten Link auf eine fremde Webseite", ext.length === 0, ext.join(" | ") || `${EXT_PAGES.length} Seiten geprüft`);
  // (3) Auswahl ändern: eine einzelne Sportart, Menü, zurück auf alle
  await p.goto(G + "/", { waitUntil: "networkidle" });
  await p.locator(".v-sp.ed").click(); await p.waitForTimeout(250); dlg = p.locator('[data-dialog="sportarten"]');
  ok("R13 „Auswahl“ öffnet die eigene Auswahl zum Ändern", /Meine Sportarten/.test(await dlg.innerText()) && (await dlg.locator('.v-pk[aria-pressed="true"]').count()) === 2);
  await dlg.locator(".v-pk.all").click(); await dlg.locator('.v-pk[data-sport="basketball"]').click(); await dlg.locator(".btn:not(.ghost)").click(); await p.waitForTimeout(700);
  chips = await chipsOf(); t6 = await txtOf();
  ok("R13 Nur eine Sportart: zwei Tipps genügen, die Ansicht wechselt sofort", (await cookie6()) === "basketball" && chips.join("|") === "Auswahl|Meine|Alle" && (await rowSports()) === "basketball" && /Basketball ·/.test(t6) && !/3\. Liga/.test(t6), `${chips.join("|")} · ${await rowSports()}`);
  await p.locator("button.menu").first().click(); await p.waitForTimeout(250);
  ok("R13 Das Menü nennt die Auswahl", /Meine Sportarten\s*Basketball/.test((await p.locator(".v-sheet").innerText()).replace(/\n/g, " ")));
  await p.locator(".v-sheet [data-menu-sports]").click(); await p.waitForTimeout(300); dlg = p.locator('[data-dialog="sportarten"]');
  ok("R13 Aus dem Menü öffnet sich die Auswahl, das Menü schließt", (await dlg.count()) === 1 && (await p.locator(".v-sheet").count()) === 0 && (await p.evaluate(() => !!document.activeElement?.closest('[data-dialog="sportarten"]'))));
  await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  ok("R13 Abbrechen (Escape) ändert nichts", (await dlg.count()) === 0 && (await cookie6()) === "basketball");
  await p.goto(G + "/nachrichten", { waitUntil: "networkidle" });
  ok("R13 Nachrichten nur Basketball: Sportleiste und Reiter des eigenen Sports", (await chipsOf()).join("|") === "Auswahl|Basketball|Alle" && /Nachrichten · Basketball/.test(await txtOf()), (await chipsOf()).join("|"));
  await ctx.addCookies([{ name: "tp_sports", value: "esport", domain: "localhost", path: "/" }]);
  await p.goto(G + "/nachrichten", { waitUntil: "networkidle" }); t6 = await txtOf();
  ok("R13 Nachrichten ohne Quelle für die eigene Sportart: ehrlicher Hinweis und Weg zu allen", /Für E-Sport gibt es noch keine Nachrichtenquelle/.test(t6) && /Nachrichten aller Sportarten zeigen/.test(t6));
  await ctx.addCookies([{ name: "tp_sports", value: "esport", domain: "localhost", path: "/" }]);
  await p.goto(G + "/", { waitUntil: "networkidle" }); t6 = await txtOf();
  ok("R13 Nur eine Sportart ohne Datenquelle: Hinweis, Demo und Weg zu allen statt einer leeren Seite", /Für E-Sport ist noch keine Datenquelle angebunden/.test(t6) && /Demo-Sportabend öffnen/.test(t6) && /Alle Sportarten anzeigen/.test(t6));
  await p.goto(G + "/profil", { waitUntil: "networkidle" });
  await p.locator(".v-linkbtn").click(); await p.waitForTimeout(250); dlg = p.locator('[data-dialog="sportarten"]');
  await dlg.locator(".v-pk.all").click(); await dlg.locator(".btn:not(.ghost)").click(); await p.waitForTimeout(600);
  await p.goto(G + "/", { waitUntil: "networkidle" });
  ok("R13 Profil: zurück auf alle Sportarten", (await cookie6()) === "alle" && (await chipsOf()).join("|") === "Auswahl|Alle|Fußball|Eishockey|Basketball|MMA|Boxen|Tennis|E-Sport", (await chipsOf()).join("|"));
  // Suche über die eigene Auswahl hinaus
  await ctx.addCookies([{ name: "tp_sports", value: "fussball", domain: "localhost", path: "/" }]);
  await p.goto(G + "/?q=Basketball", { waitUntil: "networkidle" }); t6 = await txtOf();
  const more = p.locator(".v-empty button", { hasText: "In allen Sportarten suchen" });
  ok("R13 Suche ohne Treffer in den eigenen Sportarten bietet die Suche in allen an", /Keine Treffer für „Basketball“ in deinen Sportarten/.test(t6) && (await more.count()) === 1, (await more.innerText().catch(() => "")).trim());
  await more.click(); await p.waitForTimeout(250);
  ok("R13 Ein Tipp sucht in allen Sportarten weiter", (await rowSports()) === "basketball" && /[?&]alle=1/.test(p.url()) && /[?&]q=Basketball/.test(p.url()), p.url().replace(G, ""));
  await ctx.addCookies([{ name: "tp_sports", value: "alle", domain: "localhost", path: "/" }]);
  ok("V6.1 Gäste speichern die Auswahl nur im Browser und rufen dafür keine Schnittstelle auf", !api6.some((a) => /auswahl/.test(a)), [...new Set(api6)].join(", ") || "keine Schnittstellen");
  ok("V6.1 Handy-Abläufe: keine 4xx/5xx und keine Seitenfehler", errs6.length === 0, errs6.slice(0, 4).join(" | "));
  await ctx.close();
  // (4) Überspringen, Zugangsseite, iPad
  ctx = await b.newContext({ fresh: true, ...VP6 }); p = await ctx.newPage();
  await p.goto(G + "/", { waitUntil: "networkidle" });
  await p.mouse.click(195, 40); await p.waitForTimeout(300);
  const closed = (await p.locator('[data-dialog="sportarten"]').count()) === 0, noCookie = (await cookie6()) === undefined;
  await p.reload({ waitUntil: "networkidle" });
  ok("R13 Ein Tipp neben den Dialog schließt ihn nur, gemerkt wird nichts, beim nächsten Öffnen kommt die Abfrage wieder", closed && noCookie && (await p.locator('[data-dialog="sportarten"]').count()) === 1);
  await p.locator('[data-dialog="sportarten"] .btn.ghost').click(); await p.waitForTimeout(500);
  await p.goto(G + "/live", { waitUntil: "networkidle" });
  ok("R13 „Überspringen“ merkt „alle“ und fragt nicht erneut", (await cookie6()) === "alle" && (await p.locator('[data-dialog="sportarten"]').count()) === 0);
  await ctx.close();
  ctx = await b.newContext({ fresh: true, ...VP6 }); p = await ctx.newPage();
  await p.goto("http://localhost:3101/", { waitUntil: "networkidle" });
  ok("R13 Auf der Zugangsseite erscheint keine Abfrage", /\/zugang/.test(p.url()) && (await p.locator('[data-dialog="sportarten"]').count()) === 0, p.url());
  // Wiederkehrendes Gerät (Zeitzone schon gemerkt, wie bei fast jedem echten Aufruf): Wechsel, die nur die Angaben hinter dem Fragezeichen ändern, kommen jedes Mal an.
  // Mit app/loading.tsx blieb genau das immer wieder hängen (Tipp ohne Wirkung, bis zu 30 Sekunden), ohne dass ein neuer Browser es zeigt: Dort lädt die Seite wegen der Zeitzone einmal neu.
  // Gemessen wird, ob die Adresse wechselt. Das tut sie in Next.js erst, wenn die neue Ansicht steht.
  {
    const c2 = await b.newContext({ ...VP6 }); await c2.addCookies([{ name: "tp_tz", value: "Africa/Casablanca", domain: "localhost", path: "/" }]); const q = await c2.newPage();
    const hop = async (sel, re, max = 2500) => { const t0 = Date.now(); await q.locator(sel).first().click(); const okHop = await q.waitForURL(re, { timeout: max }).then(() => true).catch(() => false); return okHop ? Date.now() - t0 : -1; };
    let tries = 0; const slow = [], ms = [];
    const run = async (name, i, sel, re) => { tries++; const d = await hop(sel, re); if (d < 0) slow.push(`${name} (Durchgang ${i + 1})`); else ms.push(d); };
    for (let i = 0; i < 8; i++) {
      await q.goto(G + "/nachrichten?s=fussball", { waitUntil: "networkidle" });
      await run("Meldung öffnen", i, ".v-nlist a.v-newsrow", /[?&]m=[0-9a-z]{12}/); await run("zurück zur Liste", i, ".v-read .bk", /nachrichten\?s=fussball$/); await run("Sportart wechseln", i, 'a[href*="s=eishockey"]', /s=eishockey/);
    }
    for (let i = 0; i < 10; i++) { await q.goto(G + "/", { waitUntil: "networkidle" }); await run("Tag wechseln", i, ".v-days a.v-day:not(.on)", /[?&]d=/); }
    for (let i = 0; i < 6; i++) { await q.goto(G + "/ligen/ger.1", { waitUntil: "networkidle" }); await run("Reiter der Liga wechseln", i, ".v-sw a:not(.on)", /tab=/); }
    ms.sort((x, y) => x - y);
    ok("Wechsel innerhalb einer Seite kommen jedes Mal an (wiederkehrendes Gerät, 40 Wechsel, je höchstens 2,5 s)", slow.length === 0 && tries === 40, slow.length ? `${tries - slow.length} von ${tries}, ohne Wirkung: ${slow.slice(0, 4).join(", ")}` : `${tries} von ${tries}, Median ${ms[ms.length >> 1]} ms, längster ${ms[ms.length - 1]} ms`);
    // Zwischen Bereichen: Die alte Ansicht bleibt stehen, bis die neue da ist. Ein Beobachter zählt jeden Platzhalter und jeden leeren Zustand dazwischen.
    await q.goto(G + "/", { waitUntil: "networkidle" });
    await q.evaluate(() => { window.__gap = []; const wrap = document.querySelector(".wrap"), see = () => { if (document.querySelector(".v-skel")) window.__gap.push("Platzhalter"); if (document.querySelector('[aria-busy="true"]')) window.__gap.push("aria-busy"); if (!wrap || wrap.childElementCount === 0 || !(wrap.textContent || "").trim()) window.__gap.push("leer"); }; new MutationObserver(see).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-busy"] }); });
    await q.locator('.v-tabs a[href="/profil"]').click();
    const there = await q.waitForURL(/\/profil$/, { timeout: 2500 }).then(() => true).catch(() => false); await q.waitForTimeout(200);
    const gap = await q.evaluate(() => [...new Set(window.__gap || ["Beobachter fehlt"])]);
    ok("Wechsel zwischen Bereichen: kein Platzhalter und kein leerer Zustand dazwischen (beobachtet)", there && gap.length === 0 && (await q.locator(".v-tabs a.on").getAttribute("href")) === "/profil", gap.join(", ") || q.url().replace(G, ""));
    // Der angetippte Eintrag zeigt die Rückmeldung, solange die Antwort aussteht (Antwort künstlich um 900 ms verzögert)
    await q.goto(G + "/", { waitUntil: "networkidle" });
    const tabColour = (h) => q.evaluate((href) => getComputedStyle(document.querySelector(`.v-tabs a[href="${href}"]`)).color, h);
    const activeBefore = await tabColour("/"), idleBefore = await tabColour("/profil"), liveBefore = await q.locator("[data-live]").count();
    await q.route((u) => u.searchParams.has("_rsc"), async (r) => { await new Promise((res) => setTimeout(res, 900)); r.continue().catch(() => {}); });
    await q.locator('.v-tabs a[href="/profil"]').click(); await q.waitForTimeout(450);
    const mid = await q.evaluate(() => { const a = document.querySelector('.v-tabs a[href="/profil"]'), live = document.querySelector("[data-live]"); return { url: location.pathname, bar: !!(a && a.querySelector(".v-pend.on")), said: live ? live.textContent : "(keine Region)", name: a ? a.innerText.trim() : "", tapped: a ? getComputedStyle(a).color : "", old: getComputedStyle(document.querySelector('.v-tabs a[href="/"]')).color }; });
    const done = await q.waitForURL(/\/profil$/, { timeout: 4000 }).then(() => true).catch(() => false); await q.waitForTimeout(250);
    const after = await q.evaluate(() => ({ bars: document.querySelectorAll(".v-pend").length, said: (document.querySelector("[data-live]") || {}).textContent || "" }));
    ok("Rückmeldung am angetippten Eintrag: sofort hervorgehoben, Balken nach 150 ms, Ansage „Lädt“ in der festen Region, danach alles weg", liveBefore === 1 && activeBefore !== idleBefore && mid.url === "/" && mid.bar && mid.said === "Lädt" && mid.name === "Profil" && mid.tapped === activeBefore && mid.old === idleBefore && done && after.bars === 0 && after.said === "", JSON.stringify({ ...mid, aktiv: activeBefore, ruhig: idleBefore }));
    await q.unroute((u) => u.searchParams.has("_rsc")).catch(() => {});
    await c2.close();
  }
  // V6.2: Die Zugangsprüfung lässt nur noch die Zugangsseite und echte Dateien aus. Adressen mit Bild-Endung oder ähnlichem Namen landen ohne Freigabe auf der Zugangsseite.
  // Dazu der Abgleich mit dem echten Verhalten: Wo der Server NICHT zur Zugangsseite umleitet, muss gateRuns (lib/publicPreview.ts) false liefern, sonst erschiene dort der Rahmen der App.
  const gateSrc = /export const GATE_MATCHER = ("(?:[^"\\]|\\.)*");/.exec(require("fs").readFileSync(require("path").join(__dirname, "..", "..", "lib", "publicPreview.ts"), "utf8"));
  const gateRe = gateSrc ? new RegExp(`^${JSON.parse(gateSrc[1])}$`, "i") : null;
  const notGated = [], leak = []; let ran = 0;
  for (const path of ["/", "/live", "/nachrichten", "/ligen/ger.1", "/einstellungen", "/x.pngx", "/x.png/y", "/x.jpeg", "/x.gif", "/x.PNG", "/ligen/bundesliga.png", "/spiel/ger.1%3A1.jpg", "/x.svg", "/x.ico", "/a/b.webp", "/zugangxyz", "/favicon.icox", "/manifest.webmanifestx", "/icon-193.png"]) {
    await p.goto("http://localhost:3101" + path, { waitUntil: "networkidle" });
    if (new URL(p.url()).pathname === "/zugang") { ran++; continue; }
    notGated.push(path); if (!gateRe || gateRe.test(path)) leak.push(path);
  }
  ok("V6.2 Ohne Freigabe führt jede Adresse außer echten Dateien zur Zugangsseite, auch mit Bild-Endung", notGated.length === 0 && ran === 19, notGated.join(" | ") || `${ran} Adressen umgeleitet`);
  const files = [];
  for (const path of ["/icon-192.png", "/manifest.webmanifest"]) { const r = await p.request.get("http://localhost:3101" + path, { maxRedirects: 0 }); files.push(`${path} ${r.status()}`); if (gateRe && gateRe.test(path)) leak.push(path); }
  ok("Echte Dateien (Icon, Manifest) bleiben ohne Freigabe erreichbar", files.every((x) => / 200$/.test(x)), files.join(", "));
  ok("Die Regel der App für „Prüfung gelaufen“ ist nie großzügiger als der Server", leak.length === 0 && !!gateRe, leak.join(" | ") || "21 Adressen verglichen");
  await ctx.close();
  // Freigegebenes Testgerät: Der Server setzt den Cookie (hält ein Jahr), fremde Herkunft und Unsinn werden abgelehnt
  const D = "http://localhost:3101";
  ctx = await b.newContext({ fresh: true, ...VP6 }); await ctx.addCookies([{ name: "tp_dev", value: "ab".repeat(32), url: D }]); p = await ctx.newPage();
  const posts = []; p.on("response", (r) => { if (r.url() === D + "/api/auswahl") posts.push(r.status()); });
  await p.goto(D + "/", { waitUntil: "networkidle" });
  dlg = p.locator('[data-dialog="sportarten"]');
  await dlg.locator('.v-pk[data-sport="fussball"]').click(); await dlg.locator(".btn:not(.ghost)").click(); await p.waitForTimeout(900);
  const ck = (await ctx.cookies(D)).find((x) => x.name === "tp_sports"), days = ck ? (ck.expires - Date.now() / 1000) / 86400 : 0;
  ok("R13 Testgerät: Der Server speichert die Auswahl als Cookie für ein Jahr", posts.join(",") === "200" && ck?.value === "fussball" && days > 300, `Antwort ${posts.join(",")}, ${ck?.value}, gültig ${Math.round(days)} Tage`);
  await p.reload({ waitUntil: "networkidle" });
  ok("R13 Testgerät: Nach dem Neuladen keine erneute Abfrage, die Auswahl gilt", (await p.locator('[data-dialog="sportarten"]').count()) === 0 && (await rowSports()) === "fussball", await rowSports());
  const bad1 = await p.request.post(D + "/api/auswahl", { data: { v: "fussball" }, headers: { origin: "https://evil.example" } });
  const bad0 = await p.request.post(D + "/api/auswahl", { data: { v: "fussball" } });
  const bad2 = await p.request.post(D + "/api/auswahl", { data: { v: 5 }, headers: { origin: D } }), bad3 = await p.request.post(D + "/api/auswahl", { data: { v: "<script>.xyz" }, headers: { origin: D } }), bad3v = (await bad3.json().catch(() => ({}))).v;
  ok("R13 Schnittstelle der Auswahl: fremde oder fehlende Herkunft 403, falscher Typ 400, Unbekanntes wird zu „alle“", bad1.status() === 403 && bad0.status() === 403 && bad2.status() === 400 && bad3.status() === 200 && bad3v === "alle", `${bad1.status()}, ${bad0.status()}, ${bad2.status()}, ${bad3.status()} ${bad3v}`);
  await ctx.close();
  ctx = await b.newContext({ fresh: true, ...VP6 }); p = await ctx.newPage();
  const noDev = await p.request.post(D + "/api/auswahl", { data: { v: "fussball" } });
  ok("R13 Schnittstelle der Auswahl: ohne freigegebenes Gerät 401", noDev.status() === 401, String(noDev.status()));
  await ctx.close();
  ctx = await b.newContext({ sports: "fussball.eishockey", viewport: { width: 1194, height: 834 }, timezoneId: "Africa/Casablanca", locale: "de-DE" }); p = await ctx.newPage();
  await p.goto(G + "/nachrichten", { waitUntil: "networkidle" });
  const listW = await p.evaluate(() => Math.round(document.querySelector(".v-nlist").getBoundingClientRect().width));
  ok("V6.2 iPad quer: Nachrichten öffnen nichts von selbst, die Übersicht hat die ganze Breite", (await p.locator(".v-read").count()) === 0 && listW > 900, `${listW} px breit`);
  const second = p.locator(".v-nlist .v-nr a.v-newsrow").first(), secondHead = (await second.locator("b").innerText()).trim();
  await second.click(); await p.waitForURL(/[?&]m=[0-9a-z]{12}/); await p.waitForTimeout(350);
  ok("R09 iPad quer: Ein Tipp auf eine Meldung öffnet sie rechts, die Liste bleibt daneben stehen", (await p.locator(".v-read h2").innerText()).trim() === secondHead && (await p.locator(".v-nlist").isVisible()) && (await p.locator('.v-nlist a.v-newsrow[aria-current="true"]').count()) === 1, secondHead.slice(0, 50));
  await p.goto(G + "/", { waitUntil: "networkidle" });
  ok("R13 iPad quer: Sportleiste und Liste folgen der Auswahl", (await chipsOf()).join("|") === "Auswahl|Meine|Alle|Fußball|Eishockey" && (await rowSports()) === "eishockey,fussball");
  await p.goto(G + "/?alle=1", { waitUntil: "networkidle" });
  const nbaId = await p.locator('li.er[data-sport="basketball"]').first().getAttribute("data-id");
  await p.goto(G + "/?e=" + encodeURIComponent(nbaId), { waitUntil: "networkidle" }); await p.waitForTimeout(300);
  ok("R13 Direktlink auf ein Event außerhalb der Auswahl öffnet sein Match Center", p.url().includes("/spiel/" + encodeURIComponent(nbaId)) || decodeURIComponent(p.url()).includes("/spiel/" + nbaId), p.url().replace(G, "").slice(0, 60));
  await ctx.addCookies([{ name: "tp_sports", value: "eishockey", domain: "localhost", path: "/" }]);
  await p.goto(G + "/nachrichten?l=eng.1", { waitUntil: "networkidle" }); chips = await chipsOf();
  ok("R13 Ältere Adresse eines Wettbewerbs außerhalb der Auswahl: Sportleiste zeigt die gezeigte Sportart als gewählt", /Nachrichten · Fußball/.test(await txtOf()) && chips.includes("Fußball") && chips.includes("Nur meine") && (await p.evaluate(() => document.querySelector("nav.v-sports .v-sp.on")?.textContent.trim())) === "Fußball", chips.join("|"));
  await ctx.close();
  // ---------- V6.2: Navigation, Modellgüte, Aktualisierung, strikte Sportauswahl, Kommentare ----------
  {
    const D2 = "http://localhost:3101", dev = [{ name: "tp_dev", value: "ab".repeat(32), url: D2 }];
    let c = await b.newContext({ viewport: { width: 1366, height: 1024 }, timezoneId: "Africa/Casablanca", locale: "de-DE" }); await c.addCookies(dev); let q = await c.newPage();
    await q.goto(D2 + "/bilanz", { waitUntil: "networkidle" });
    const rail = await q.evaluate(() => [...document.querySelectorAll(".v-rail a.v-ri")].map((a) => a.textContent.trim()));
    ok("V6.2 Genau neun Hauptbereiche in der vereinbarten Reihenfolge", rail.join("|") === "Heute|Live|Ligen|News|Meine Tipps|Analysen|Community|Creator|Profil", rail.join("|"));
    const sub = await q.evaluate(() => [...document.querySelectorAll(".v-rail .v-rsub a")].map((a) => `${a.textContent.trim()}${a.classList.contains("on") ? "*" : ""}`));
    ok("V6.2 Analysen klappt in der Leiste seine fünf Unterpunkte auf, Modellgüte ist markiert", sub.join("|") === "Spiele|Modellgüte*|Wochenrückblick|Modellwerte|Weitere Werkzeuge", sub.join("|"));
    const g = await q.evaluate(() => ({ big: document.querySelector(".v-guete .big b")?.textContent ?? "", txt: document.querySelector(".v-guete")?.textContent ?? "", exp: document.querySelector("details.v-expert")?.open, brierTop: /Brier/.test(document.querySelector(".v-guete")?.textContent ?? "") || /Brier/.test(document.querySelector(".v-streak")?.textContent ?? ""), lg: [...document.querySelectorAll(".v-lgq b")].map((x) => x.textContent).slice(0, 3), codes: [...document.querySelectorAll(".v-lgq")].some((x) => /\b[a-z]{3}\.\d\b|uefa\./.test(x.textContent)) }));
    ok("V6.2 Modellgüte: große Trefferquote mit Anzahl und Zeitraum, Fachbegriffe nur aufgeklappt", /^\d+ %$/.test(g.big.replace(/\s/g, " ").trim()) && /von \d+ Spielen/.test(g.txt) && /bis/.test(g.txt) && g.exp === false && !g.brierTop, JSON.stringify({ big: g.big, exp: g.exp }));
    ok("V6.2 Modellgüte: Wettbewerbe ausgeschrieben mit Flagge statt Kürzel", g.lg.length > 0 && !g.codes && g.lg.some((x) => /Bundesliga|Premier League/.test(x)), g.lg.join(" | "));
    ok("V6.2 Modellgüte: Diagramm erwartet gegen tatsächlich", (await q.locator(".v-calib .r").count()) > 2);
    for (const path of ["/", "/nachrichten", "/analysen", "/profil"]) { await q.goto(D2 + path, { waitUntil: "networkidle" }); await q.waitForTimeout(300); }
    const upd = await q.locator("[data-refresh]").first().innerText();
    ok("V6.2 Aktualisieren oben rechts mit „aktualisiert“ statt „Seite erstellt“", /aktualisiert/i.test(upd) && !/Seite erstellt/.test(await q.locator("body").innerText()), upd);
    await q.goto(D2 + "/creator", { waitUntil: "networkidle" });
    ok("V6.2 Creator ist ein eigener Bereich", (await q.locator('.v-rail a.v-ri.on').innerText()).trim() === "Creator");
    await q.goto(D2 + "/analysen/creator", { waitUntil: "networkidle" });
    ok("V6.2 Alte Creator-Adresse führt zum neuen Bereich", new URL(q.url()).pathname === "/creator", q.url());
    await c.close();
    // Nur Eishockey gewählt: nirgends automatisch Fußball, stattdessen nächste Begegnungen oder „Alle Sportarten anzeigen“
    c = await b.newContext({ sports: "eishockey", viewport: { width: 390, height: 844 }, timezoneId: "Africa/Casablanca", locale: "de-DE" }); await c.addCookies(dev); q = await c.newPage();
    const soccer = /Bundesliga|Premier League|La Liga|Serie A|Ligue 1|Champions League|Fußball|FC |Seestadt|Waldau/;
    const leak = [];
    for (const path of ["/", "/analysen", "/bilanz", "/rueckblick", "/nachrichten", "/meine-tipps", "/analysen/werkzeuge"]) {
      await q.goto(D2 + path, { waitUntil: "networkidle" }); await q.waitForTimeout(250);
      // Meine Tipps: Was die Person selbst getippt oder gemerkt hat, bleibt sichtbar (ihre eigene Wahl). Geprüft werden dort die automatischen Vorschläge.
      const main = await q.evaluate((mt) => { if (mt) return document.querySelector('[aria-label="Spiel auswählen"]')?.innerText ?? ""; const w = document.querySelector(".wrap").cloneNode(true); w.querySelectorAll(".v-scope,.v-sports,nav,.v-tabsbar,.scroll,[data-scope]").forEach((x) => x.remove()); return w.innerText; }, path === "/meine-tipps");
      if (soccer.test(main)) leak.push(`${path}: ${main.match(soccer)[0]}`);
    }
    ok("V6.2 Nur Eishockey gewählt: keine Fußballnachrichten oder Fußballanalysen auf Heute, Analysen, Modellgüte, Wochenrückblick, News, Meine Tipps, Modellwerte", leak.length === 0, leak.join(" | ") || "7 Seiten ohne Fußball");
    await c.close();
    c = await b.newContext({ sports: "basketball", viewport: { width: 390, height: 844 }, timezoneId: "Africa/Casablanca", locale: "de-DE" }); await c.addCookies(dev); q = await c.newPage();
    await q.goto(D2 + "/analysen", { waitUntil: "networkidle" });
    const an = await q.locator(".wrap").innerText();
    ok("V6.2 Ohne Daten in der eigenen Sportart: nächste Begegnungen und freiwillig „Alle Sportarten anzeigen“", !/Premier League|Bundesliga/.test(an) && /Alle Sportarten anzeigen/.test(an), an.slice(0, 160).replace(/\n/g, " "));
    await c.close();
    // Kommentare direkt unter dem Spiel
    c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "Africa/Casablanca", locale: "de-DE" }); await c.addCookies(dev); q = await c.newPage();
    await q.goto(D2 + "/", { waitUntil: "networkidle" }); await q.locator("li.er a.er-a").first().click(); await q.waitForURL(/\/spiel\//);
    await q.waitForSelector(".v-comments", { timeout: 8000 }).catch(() => {});
    ok("V6.2 Kommentarfeld direkt unter dem Spiel, ohne Reiter", (await q.locator("#kommentare").count()) === 1 && (await q.locator(".v-comments").count()) === 1);
    await c.close();
  }
  await b.close();
  console.log(out.join("\n"));
})().catch((e) => { console.log(out.join("\n")); console.log("ABBRUCH", e.message.slice(0, 300)); process.exit(1); });
