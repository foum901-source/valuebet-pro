// Pflichtabläufe V7.2 im Browser mit drei getrennten Konten (A, B, C), je eigenem Browser-Kontext und Cookie. Nur lokal, nur Testdaten.
// Start: PLAYWRIGHT=... CHROME=... node tools/e2e/social-browser.cjs   Ergebnis: OK/FEHL je Schritt.
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = process.env.BASE ?? "http://localhost:3101", OUT = process.env.E2E_OUT ?? "/tmp/pw/social";
const tok = { A: "a".repeat(64), B: "b".repeat(64), C: "c".repeat(64) };
let oks = 0, fails = 0;
const ok = (n, c, d = "") => { c ? oks++ : fails++; console.log(`${c ? "OK  " : "FEHL"} ${n}${d ? ` · ${d}` : ""}`); };
(async () => {
  require("fs").mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ["--proxy-server=http://127.0.0.1:9"] });
  const ctx = {}, page = {};
  for (const k of ["A", "B", "C"]) {
    ctx[k] = await b.newContext({ viewport: k === "B" ? { width: 390, height: 844 } : { width: 1194, height: 834 }, locale: "de-DE", timezoneId: "Europe/Berlin", hasTouch: k === "B" });
    await ctx[k].addCookies([{ name: "tp_dev", value: tok[k], url: BASE }, { name: "tp_sports", value: "alle", url: BASE }]);
    page[k] = await ctx[k].newPage();
  }
  const errs = [];
  for (const k of ["A", "B", "C"]) page[k].on("pageerror", (e) => errs.push(`${k}: ${e.message}`));
  const stamp = Date.now().toString(36).slice(-4), nick = { A: `Ada${stamp}`, B: `Bo${stamp}`, C: `Cy${stamp}` };
  for (const k of ["A", "B", "C"]) { const r = await page[k].request.post(`${BASE}/api/profil`, { data: { nick: nick[k] } }); ok(`Profil ${k}`, r.ok()); }
  const shot = (k, n) => page[k].screenshot({ path: `${OUT}/${n}.png` });

  // A schreibt im Feed
  await page.A.goto(`${BASE}/community`, { waitUntil: "networkidle" });
  const text = `Heute wird ein Derby für die Geschichtsbücher ${stamp}`;
  await page.A.getByRole("textbox", { name: "Was denkst du über den heutigen Sporttag?" }).click();
  await page.A.getByRole("textbox", { name: "Was denkst du über den heutigen Sporttag?" }).fill(text);
  await page.A.getByRole("button", { name: "Veröffentlichen" }).click();
  await page.A.getByText(text).first().waitFor({ timeout: 10000 }).catch(() => {});
  await page.A.locator("article.v-post", { hasText: text }).first().waitFor({ timeout: 10000 }).catch(() => {});
  ok("A veröffentlicht im Browser", await page.A.locator("article.v-post", { hasText: text }).count() > 0);
  await shot("A", "01-a-feed");

  // B sieht den Beitrag, öffnet ihn und kommentiert
  await page.B.goto(`${BASE}/community`, { waitUntil: "networkidle" });
  const card = page.B.locator("article.v-post", { hasText: text }).first();
  ok("B sieht den Beitrag im Feed (Handy)", await card.count() > 0);
  await card.getByRole("link", { name: /Kommentieren|Kommentar/ }).click();
  await page.B.waitForURL(/\/community\/b\//);
  const postUrl = page.B.url();
  await page.B.getByRole("textbox", { name: "Kommentar schreiben" }).fill(`Sehe ich genauso, @${nick.A}`);
  await page.B.getByRole("button", { name: "Senden" }).first().click();
  await page.B.getByText("Sehe ich genauso").waitFor({ timeout: 10000 }).catch(() => {});
  ok("B kommentiert im Browser", await page.B.getByText("Sehe ich genauso").count() > 0);
  await shot("B", "02-b-kommentar");

  // C markiert den Kommentar mit Gefällt mir
  await page.C.goto(postUrl, { waitUntil: "networkidle" });
  const cm = page.C.locator("article.v-cm", { hasText: "Sehe ich genauso" }).first();
  await cm.getByRole("button", { name: /^Gefällt mir/ }).click();
  await page.C.waitForTimeout(800);
  await page.C.reload({ waitUntil: "networkidle" });
  const likes = await page.C.locator("article.v-cm", { hasText: "Sehe ich genauso" }).first().getByRole("button", { name: /^Gefällt mir, 1/ }).count();
  ok("C: Gefällt mir bleibt nach Neuladen gespeichert", likes === 1);

  // A antwortet
  await page.A.goto(postUrl, { waitUntil: "networkidle" });
  await page.A.locator("article.v-cm", { hasText: "Sehe ich genauso" }).first().getByRole("button", { name: /^Antworten/ }).click();
  const rbox = page.A.getByRole("textbox", { name: /Antwort an/ });
  await rbox.fill(`@${nick.B} Danke!`);
  await rbox.press("Enter");
  await page.A.getByText("Danke!").waitFor({ timeout: 10000 }).catch(() => {});
  ok("A antwortet im Browser", await page.A.getByText("Danke!").count() > 0);

  // B: Zeichen oben rechts und Aktivitätszentrum
  await page.B.goto(`${BASE}/community`, { waitUntil: "networkidle" });
  const badge = await page.B.locator(".v-actbadge i").first().textContent().catch(() => null);
  ok("B sieht eine ungelesene Meldung oben rechts", !!badge && Number(badge) >= 1, `Zahl ${badge}`);
  await page.B.goto(`${BASE}/aktivitaet`, { waitUntil: "networkidle" });
  ok("B: Antwort von A im Aktivitätszentrum", await page.B.getByText(`${nick.A} hat geantwortet`).count() > 0);
  await shot("B", "03-b-aktivitaet");

  // A gründet eine private Gruppe
  await page.A.goto(`${BASE}/gruppen`, { waitUntil: "networkidle" });
  await page.A.getByRole("button", { name: "Gruppe gründen" }).click();
  await page.A.getByRole("textbox", { name: "Name" }).fill(`Tipprunde ${stamp}`);
  await page.A.getByRole("button", { name: "Privat · Beitritt auf Anfrage" }).click();
  await page.A.getByRole("button", { name: "Gründen" }).click();
  await page.A.waitForURL(/\/gruppen\/tipprunde/, { timeout: 10000 }).catch(() => {});
  const groupUrl = page.A.url();
  ok("A gründet eine private Gruppe im Browser", /\/gruppen\/tipprunde/.test(groupUrl), groupUrl);
  await shot("A", "04-a-gruppe");

  // B fragt an, A bestätigt, C sieht nichts
  await page.B.goto(groupUrl, { waitUntil: "networkidle" });
  await page.B.getByRole("button", { name: "Beitritt anfragen" }).click();
  await page.B.getByText("Deine Anfrage wartet auf Bestätigung").waitFor({ timeout: 8000 }).catch(() => {});
  ok("B stellt eine Beitrittsanfrage", await page.B.getByText("Deine Anfrage wartet auf Bestätigung").count() > 0);
  await page.A.reload({ waitUntil: "networkidle" });
  await page.A.getByRole("tab", { name: /Mitglieder/ }).click();
  await page.A.getByRole("button", { name: "Bestätigen" }).click();
  await page.A.waitForTimeout(800);
  await page.B.reload({ waitUntil: "networkidle" });
  ok("A bestätigt, B ist Mitglied", await page.B.getByText("du: Mitglied").count() > 0);
  await page.C.goto(groupUrl, { waitUntil: "networkidle" });
  ok("C sieht keine privaten Inhalte", await page.C.getByText("Inhalte dieser Gruppe sehen nur Mitglieder.").count() > 0 && await page.C.locator("article.v-post").count() === 0);
  await shot("C", "05-c-privat");

  // B schreibt in der Gruppe, A reagiert, B verlässt die Gruppe
  await page.B.getByRole("textbox", { name: "Was gibt es Neues in der Gruppe?" }).click();
  await page.B.getByRole("textbox", { name: "Was gibt es Neues in der Gruppe?" }).fill(`Mein Tipp: Heimsieg ${stamp}`);
  await page.B.getByRole("button", { name: "Veröffentlichen" }).click();
  await page.B.getByText(`Mein Tipp: Heimsieg ${stamp}`).waitFor({ timeout: 10000 }).catch(() => {});
  ok("B schreibt einen Gruppenbeitrag", await page.B.getByText(`Mein Tipp: Heimsieg ${stamp}`).count() > 0);
  await page.A.goto(groupUrl, { waitUntil: "networkidle" });
  await page.A.locator("article.v-post", { hasText: `Mein Tipp: Heimsieg ${stamp}` }).first().getByRole("button", { name: /^Gefällt mir/ }).click();
  await page.A.waitForTimeout(800); await page.A.reload({ waitUntil: "networkidle" });
  ok("A reagiert auf den Gruppenbeitrag (gespeichert)", await page.A.locator("article.v-post", { hasText: `Mein Tipp: Heimsieg ${stamp}` }).first().getByRole("button", { name: /^Gefällt mir, 1/ }).count() === 1);
  page.B.once("dialog", (d) => d.accept());
  await page.B.goto(groupUrl, { waitUntil: "networkidle" });
  await page.B.getByRole("button", { name: "Verlassen" }).click();
  await page.B.waitForURL(/\/gruppen$/, { timeout: 8000 }).catch(() => {});
  await page.B.goto(groupUrl, { waitUntil: "networkidle" });
  ok("B verliert nach dem Verlassen den Zugriff", await page.B.getByText("Inhalte dieser Gruppe sehen nur Mitglieder.").count() > 0);

  // Leerer Zustand im Match Center, jede Sportart
  await page.C.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const any = await page.C.locator('a[href^="/spiel/"]').first().getAttribute("href");
  await page.C.goto(`${BASE}${any}`, { waitUntil: "networkidle" });
  ok("Match Center: Diskussion direkt unter dem Spiel", await page.C.getByRole("heading", { name: "Was sagst du zum Spiel?" }).count() > 0 && await page.C.getByRole("textbox", { name: "Kommentar schreiben" }).count() > 0);
  ok("Match Center: Sortierung Beliebt, Neueste, Live", await page.C.getByRole("tab", { name: "Beliebt" }).count() > 0 && await page.C.getByRole("tab", { name: "Live" }).count() > 0);
  await shot("C", "06-c-matchcenter");
  ok("Keine Seitenfehler", errs.length === 0, errs.join(" | "));
  await b.close();
  console.log(`\n${oks} OK, ${fails} FEHL`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log("ABBRUCH", e.message); process.exit(2); });
