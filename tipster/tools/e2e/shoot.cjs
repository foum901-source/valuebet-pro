// Bildschirmfotos der lokal laufenden App. Aufruf: node tools/e2e/shoot.cjs <playwright> <prefix> <vp-liste> <seiten-json> [light|dark]
// vp: phone (390×844), phone2 (430×932), ipad11p (820×1180), ipadp (834×1194), ipadl (1194×834), ipad13l (1366×1024), desk (1440×900)
// Umgebung: BASE (Standard http://localhost:3100), SPORTS (Cookie tp_sports, "-" für keine Auswahl), E2E_OUT (Zielordner), E2E_IMG (Ordner mit erfundenen Beispielbildern crest-0..5.png und lead-0..3.jpg), COOKIE (name=wert für das Testgerät), CHROME, FULL=1
const { chromium } = require(process.argv[2]);
const VP = { phone: [390, 844], phone2: [430, 932], ipadp: [834, 1194], ipadl: [1194, 834], ipad11p: [820, 1180], ipad13l: [1366, 1024], desk: [1440, 900] };
(async () => {
  const [, , , prefix, vps, pagesJson, theme = "light"] = process.argv;
  const base = process.env.BASE || "http://localhost:3100", pages = JSON.parse(pagesJson), full = process.env.FULL === "1";
  const OUT = process.env.E2E_OUT || "./e2e-shots", IMG = process.env.E2E_IMG || "";
  require("fs").mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ["--no-sandbox", "--disable-background-networking", "--disable-component-update", "--no-first-run", "--proxy-server=http://127.0.0.1:9"] }); // kein Weg nach außen, siehe flow.cjs
  const errs = [];
  for (const vp of vps.split(",")) {
    const [w, h] = VP[vp];
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: vp.startsWith("phone") ? 2 : 1, timezoneId: "Africa/Casablanca", locale: "de-DE" });
    if (process.env.COOKIE) { const [n, v] = process.env.COOKIE.split("="); await ctx.addCookies([{ name: n, value: v, url: base }]); }
    // Persönliche Sportauswahl: Standard "alle" (ohne Abfrage beim ersten Öffnen). SPORTS=fussball.eishockey setzt eine Auswahl, SPORTS=- lässt den Cookie weg und zeigt die Abfrage.
    if (process.env.SPORTS !== "-") await ctx.addCookies([{ name: "tp_sports", value: process.env.SPORTS || "alle", url: base }]);
    const p = await ctx.newPage();
    // Fremde Bilder gibt es lokal nicht: erfundene Beispielbilder einsetzen (Wappen nach Nummer, Aufmacher nach Nummer).
    const fs = require("fs"), num = (u) => (+((u.match(/(\d+)\.(png|jpg)/) || [])[1] || 0));
    await p.route(/https:\/\/a\.espncdn\.com\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: IMG ? fs.readFileSync(`${IMG}/crest-${num(r.request().url()) % 6}.png`) : Buffer.alloc(0) }));
    await p.route(/https:\/\/bilder\.quelle-(eins|drei)\.example\//, (r) => r.fulfill({ status: 200, contentType: "image/jpeg", body: IMG ? fs.readFileSync(`${IMG}/lead-${num(r.request().url()) % 4}.jpg`) : Buffer.alloc(0) }));
    p.on("response", (r) => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url().replace(base, "")}`); });
    p.on("pageerror", (e) => errs.push("pageerror " + e.message));
    p.on("console", (m) => { if (m.type() === "error") errs.push("console " + m.text().slice(0, 200)); });
    await p.goto(base + "/zugang").catch(() => {});
    await p.evaluate((t) => { localStorage.setItem("tp_theme", t); localStorage.setItem("tp_tour_done", "1"); }, theme);
    if (process.env.SEED) await p.evaluate((s) => { for (const [k, v] of Object.entries(JSON.parse(s))) localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); }, process.env.SEED);
    for (const [name, path] of Object.entries(pages)) {
      await p.goto(base + path, { waitUntil: "networkidle" }).catch((e) => errs.push("goto " + path + " " + e.message.slice(0, 80)));
      await p.waitForTimeout(350);
      await p.screenshot({ path: `${OUT}/${prefix}-${vp}-${theme}-${name}.png`, fullPage: full });
    }
    await ctx.close();
  }
  console.log([...new Set(errs)].join("\n") || "keine 4xx/5xx/Seitenfehler");
  await b.close();
})();
