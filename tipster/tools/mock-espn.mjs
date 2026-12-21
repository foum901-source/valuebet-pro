// NUR FÜR LOKALE SCREENSHOTS/TESTS. Liefert ERFUNDENE Daten mit erfundenen Namen in der Form der echten ESPN-Antworten
// (Status, Abschnittsergebnisse, Ereignisse und Statistik wie am 19./20.12.2026 geprüft). Nie in Produktion einsetzen.
import http from "node:http";
const POOL = ["Nordstadt", "Hafenstadt", "Südkap", "Bergwerk", "Seestadt", "Waldau", "Altenfurt", "Neumühle", "Rotenbach", "Lindental", "Sankt Veit", "Oberfeld", "Weißenau", "Kronstein", "Falkenried", "Mittelberg"];
const SOCCER_TODAY = ["ger.1", "ger.2", "eng.1", "esp.1", "ita.1", "fra.1", "uefa.champions", "ger.dfb_pokal"];
const slugOf = (u) => u.split("/sports/")[1]?.split("/").slice(0, -1).join("/") ?? "";
const kind = (u) => (u.includes("basketball") ? "nba" : u.includes("hockey") ? "nhl" : "soccer");
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
function teams(u) {
  const k = kind(u), off = hash(slugOf(u)) % POOL.length, n = k === "soccer" ? 8 : 6, suffix = k === "nba" ? " Falken" : k === "nhl" ? " Eisbären" : "";
  return Array.from({ length: n }, (_, i) => ({ id: String(100 + ((off + i) % POOL.length) + (k === "nba" ? 500 : k === "nhl" ? 700 : 0)), name: `${k === "soccer" && ((off + i) % POOL.length) % 3 === 0 ? "FC " : ""}${POOL[(off + i) % POOL.length]}${suffix}` }));
}
const stat = (pairs) => pairs.map(([name, displayValue]) => ({ name, displayValue: String(displayValue) }));
function scoreboard(u, date) {
  const k = kind(u), slug = slugOf(u).split("/").pop(), list = teams(u), y = +date.slice(0, 4), m = +date.slice(4, 6) - 1, d = +date.slice(6, 8), events = [];
  const today = new Date().toISOString().slice(0, 10).replaceAll("-", "") === date, nowH = new Date().getUTCHours();
  if (k === "soccer" && !SOCCER_TODAY.includes(slug) && hash(slug + date) % 5 !== 0) return { events };
  for (let i = 0; i + 1 < list.length; i += 2) {
    const h = list[i], a = list[i + 1], slot = i / 2;
    // heute: ein beendetes, ein laufendes, eins in der Pause, der Rest kommt noch. Andere Tage: nur Ansetzungen oder Ergebnisse.
    const st = !today ? (date < new Date().toISOString().slice(0, 10).replaceAll("-", "") ? "post" : "pre") : slot === 0 ? "post" : slot === 1 ? "in" : slot === 2 && k === "soccer" ? "half" : "pre";
    // Anstehende Spiele von heute liegen immer nach jetzt und noch am selben Tag (UTC). So laufen die Prüfungen auch kurz vor Mitternacht.
    const hour = st === "pre" && today ? Math.min(23, nowH + 1 + slot) : 13 + slot * 2, endMs = Date.UTC(y, m, d, 23, 59), soon = Math.min(Date.UTC(y, m, d, hour, slot % 2 ? 30 : 0), endMs - (6 - Math.min(slot, 5)) * 60e3);
    const when = new Date(st === "pre" && today ? Math.max(soon, Date.now() + 60e3) : Date.UTC(y, m, d, hour, slot % 2 ? 30 : 0)).toISOString();
    const hs = k === "nba" ? [28, 24, 31, 25] : k === "nhl" ? [1, 2, 0] : [1, 1], as = k === "nba" ? [22, 30, 27, 24] : k === "nhl" ? [1, 1, 1] : [0, 1];
    const upto = st === "post" ? hs.length : st === "in" ? (k === "soccer" ? 2 : 2) : st === "half" ? 1 : 0, sum = (x) => x.slice(0, upto).reduce((p, q) => p + q, 0);
    const lines = (x) => (k === "soccer" || !upto ? undefined : x.slice(0, upto).map((v, p) => ({ value: v, displayValue: String(v), period: p + 1 })));
    // Ein verlegtes Spiel (heute, Serie A, viertes Spiel): Die Quelle meldet dafür "post" ohne Abschluss. Die App darf es nie als beendet zeigen.
    if (today && slug === "ita.1" && slot === 3) { events.push({ id: `${date}${slot}1`, date: when, status: { clock: 0, displayClock: "0'", period: 0, type: { name: "STATUS_POSTPONED", state: "post", completed: false, shortDetail: "Postponed" } }, competitions: [{ competitors: [{ homeAway: "home", team: { id: h.id, displayName: h.name } }, { homeAway: "away", team: { id: a.id, displayName: a.name } }] }] }); continue; }
    const status = st === "pre" ? { clock: 0, displayClock: "0'", period: 0, type: { name: "STATUS_SCHEDULED", state: "pre", completed: false, shortDetail: "Scheduled" } }
      : st === "post" ? { clock: 5400, displayClock: k === "soccer" ? "90'+4'" : "0:00", period: hs.length, type: { name: k === "soccer" ? "STATUS_FULL_TIME" : "STATUS_FINAL", state: "post", completed: true, shortDetail: k === "soccer" ? "FT" : "Final" } }
      : st === "half" ? { clock: 2700, displayClock: "45'", period: 1, type: { name: "STATUS_HALFTIME", state: "in", completed: false, shortDetail: "HT" } }
      : { clock: 419, displayClock: k === "soccer" ? "63'" : k === "nba" ? "6:59" : "12:40", period: 2, type: { name: k === "soccer" ? "STATUS_SECOND_HALF" : "STATUS_IN_PROGRESS", state: "in", completed: false, shortDetail: k === "soccer" ? "63'" : "6:59 - 2nd" } };
    const details = k !== "soccer" || !upto ? undefined : [
      { type: { id: "70", text: "Goal" }, clock: { value: 720, displayValue: "12'" }, team: { id: h.id }, scoringPlay: true, redCard: false, yellowCard: false, penaltyKick: false, ownGoal: false, shootout: false, athletesInvolved: [{ displayName: "Demo Brandt" }] },
      { type: { id: "94", text: "Yellow Card" }, clock: { value: 1860, displayValue: "31'" }, team: { id: a.id }, scoringPlay: false, redCard: false, yellowCard: true, athletesInvolved: [{ displayName: "Demo Okonkwo" }] },
      ...(upto > 1 ? [{ type: { id: "70", text: "Goal" }, clock: { value: 3120, displayValue: "52'" }, team: { id: a.id }, scoringPlay: true, penaltyKick: true, athletesInvolved: [{ displayName: "Demo Petersen" }] },
        { type: { id: "70", text: "Goal" }, clock: { value: 3480, displayValue: "58'" }, team: { id: h.id }, scoringPlay: true, athletesInvolved: [{ displayName: "Demo Yilmaz" }] }] : [])];
    const stats = (home) => !upto ? undefined : k === "soccer" ? stat([["possessionPct", home ? 56.2 : 43.8], ["totalShots", home ? 11 : 6], ["shotsOnTarget", home ? 5 : 2], ["wonCorners", home ? 4 : 3], ["foulsCommitted", home ? 8 : 11]])
      : k === "nba" ? stat([["fieldGoalPct", home ? 47.1 : 44.4], ["threePointPct", home ? 36.0 : 33.3], ["freeThrowPct", home ? 81.0 : 75.0], ["rebounds", home ? 24 : 21], ["assists", home ? 14 : 12]]) : stat([["saves", home ? 17 : 19], ["savePct", home ? ".895" : ".864"]]);
    const comp = (t, home, arr) => ({ homeAway: home ? "home" : "away", score: upto ? String(sum(arr)) : undefined, linescores: lines(arr), statistics: stats(home), team: { id: t.id, displayName: t.name, logo: `https://a.espncdn.com/i/teamlogos/test/500/${t.id}.png` } });
    events.push({ id: `${date}${slot}${k === "nba" ? 9 : k === "nhl" ? 7 : 1}`, date: when, status, competitions: [{ neutralSite: k === "nba" && slot === 2, venue: { fullName: `Demo-Arena ${h.name}` }, details, competitors: [comp(h, true, hs), comp(a, false, as)] }] });
  }
  return { events };
}
function standings(u) {
  const k = kind(u), list = teams(u);
  const entries = list.map((t, i) => { const gp = 20, w = 14 - i, l = gp - w - (k === "soccer" ? 2 : 0), stats = k === "nba"
    ? [["wins", w], ["losses", gp - w], ["pointsFor", 2300 - i * 40], ["pointsAgainst", 2200 + i * 30]]
    : [["gamesPlayed", gp], ["pointsFor", 40 - i * 3], ["pointsAgainst", 18 + i * 3], ["points", w * 3 + 2], ["wins", w], ["ties", k === "soccer" ? 2 : 0], ["losses", l], ["rank", i + 1]];
    return { team: { id: t.id, displayName: t.name, logos: [{ href: `https://a.espncdn.com/i/teamlogos/test/500/${t.id}.png` }] }, stats: stats.map(([name, value]) => ({ name, value })) }; });
  return { children: [{ standings: { entries } }] };
}
function schedule(u) {
  const list = teams(u), id = u.split("/teams/")[1]?.split("/")[0], me = list.find((t) => t.id === id) ?? list[0], others = list.filter((t) => t.id !== me.id), events = [];
  others.slice(0, 5).forEach((o, i) => { const home = i % 2 === 0, hs = (i * 2 + 1) % 4, as = (i + 2) % 3; events.push({ id: `9${id}${i}`, date: new Date(Date.now() - (i + 1) * 7 * 86400e3).toISOString(), competitions: [{ status: { type: { state: "post", completed: true } }, competitors: [
    { homeAway: "home", score: { value: hs, displayValue: String(hs) }, team: { id: home ? me.id : o.id, displayName: home ? me.name : o.name } }, { homeAway: "away", score: { value: as, displayValue: String(as) }, team: { id: home ? o.id : me.id, displayName: home ? o.name : me.name } }] }] }); });
  return { events };
}
// Erfundene Meldungen zu den erfundenen Vereinen. Links und Bildadressen zeigen auf reservierte Beispielnamen (".example"), die es im Netz nicht gibt (die Bilder ersetzt das Screenshot-Werkzeug).
const HEADS = [["Aufstellung: Mittelberg ohne Kapitän gegen Nordstadt", "Der Trainer stellt auf zwei Positionen um. Die Startelf steht seit dem Mittag fest."], ["Seestadt verlängert mit Trainer bis 2029", "Der Verein setzt nach dem besten Saisonstart seit Jahren auf Kontinuität."], ["Rotenbach dreht das Spiel in der Schlussphase", ""], ["Liga bestätigt den Spielplan für die Rückrunde", "Alle Termine bis zum 24. Spieltag sind zeitgenau angesetzt."], ["Falkenried holt Verteidiger aus der zweiten Liga", ""], ["Pokal: Viertelfinale wird am Sonntag ausgelost", "Acht Vereine sind noch im Wettbewerb."], ["Hafenstadt meldet ausverkauftes Stadion", ""], ["Aufstellung: Mittelberg ohne Kapitän gegen Nordstadt", "Doppelte Meldung zum Prüfen der Dublettenregel."]];
// Erfundene Eishockey-Meldungen für die Prüfung der persönlichen Sportauswahl (Testquelle 3).
const HOCKEY = [["Eisbären Musterstadt gewinnen das Derby nach Verlängerung", "Das entscheidende Tor fiel in der 63. Minute. Der Torhüter hielt 38 Schüsse."], ["Liga terminiert das Winterspiel unter freiem Himmel", "Gespielt wird am zweiten Januarwochenende."], ["Nordlichter verpflichten Verteidiger bis Saisonende", ""]];
const rssHockey = () => `<?xml version="1.0"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>Testfeed Eishockey</title>${HOCKEY.map(([t, d], i) => `<item><title><![CDATA[${t}]]></title><link>https://www.quelle-drei.example/test/eishockey/${i}</link><pubDate>${new Date(Date.now() - (i * 41 + 12) * 60e3).toUTCString()}</pubDate><description><![CDATA[${d}]]></description><content:encoded><![CDATA[<img src="https://bilder.quelle-drei.example/test/e${i}.jpg">]]></content:encoded></item>`).join("")}</channel></rss>`;
function rss(withImg) {
  const items = HEADS.filter((_, i) => (i % 2 === 0) === withImg || i === 7).map(([t, d], i) => `<item><title><![CDATA[${t}]]></title><link>https://www.${withImg ? "quelle-eins" : "quelle-zwei"}.example/test/${i}</link><pubDate>${new Date(Date.now() - (i * 37 + (withImg ? 9 : 21)) * 60e3).toUTCString()}</pubDate><description><![CDATA[${d}]]></description>${withImg ? `<content:encoded><![CDATA[<img src="https://bilder.quelle-eins.example/test/${i}.jpg">]]></content:encoded>` : ""}</item>`);
  return `<?xml version="1.0"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>Testfeed</title>${items.join("")}</channel></rss>`;
}
// Zähler für Messungen: wie viele Abrufe eine Ansicht bei der "Quelle" auslöst (GET /__count, mit ?reset=1 zurücksetzen).
let hits = 0;
http.createServer((req, res) => {
  const url = new URL(req.url, "http://x"), u = url.pathname; res.setHeader("content-type", "application/json");
  if (u === "/__count") { const n = hits; if (url.searchParams.get("reset") === "1") hits = 0; return res.end(JSON.stringify({ hits: n })); }
  hits++;
  if (u.includes("/scoreboard")) return res.end(JSON.stringify(scoreboard(u, url.searchParams.get("dates") || "20261220")));
  if (u.includes("/standings")) return res.end(JSON.stringify(standings(u)));
  if (u.includes("/schedule")) return res.end(JSON.stringify(schedule(u)));
  if (u.startsWith("/rss/")) { res.setHeader("content-type", "application/rss+xml"); return res.end(u.endsWith("t3") ? rssHockey() : rss(u.endsWith("t1"))); }
  res.end(JSON.stringify({ articles: [], events: [] }));
}).listen(Number(process.env.MOCK_PORT) || 4010, () => console.log(`mock-espn auf ${Number(process.env.MOCK_PORT) || 4010}`));
