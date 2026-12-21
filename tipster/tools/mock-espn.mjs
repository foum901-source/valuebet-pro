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

// Einzelsportarten (MMA, Tennis) in der Form der echten ESPN-Antworten vom 21.12.2026, mit erfundenen Namen. Nur heute.
const FIGHTERS = ["Demo Arndt", "Demo Brandl", "Demo Cerny", "Demo Dorn", "Demo Ebner", "Demo Falk", "Demo Gruber", "Demo Hahn"];
function solo(u, date) {
  const today = new Date().toISOString().slice(0, 10).replaceAll("-", "") === date, base = Date.now();
  if (!today) return { events: [] };
  const st = (state, period = 0, clock = "0:00", completed = state === "post") => ({ clock: 0, displayClock: clock, period, type: { name: state === "post" ? "STATUS_FINAL" : state === "in" ? "STATUS_IN_PROGRESS" : "STATUS_SCHEDULED", state, completed, detail: state === "post" ? "Final" : "Scheduled" } });
  const ath = (i, extra = {}) => ({ id: String(900 + i), type: "athlete", athlete: { displayName: FIGHTERS[i], fullName: FIGHTERS[i], flag: { href: "https://a.espncdn.com/i/teamlogos/countries/500/ger.png" } }, records: [{ summary: `${10 + i}-${i}-0` }], ...extra });
  if (u.includes("/mma/")) {
    const when = (h) => new Date(base + h * 3600e3).toISOString();
    const bout = (id, i, j, s, extra) => ({ id, date: s.type.state === "pre" ? when(2) : when(-1), type: { abbreviation: id.endsWith("1") ? "W Strawweight" : "Lightweight" }, format: { regulation: { periods: 3 } }, timeValid: true, venue: { fullName: "Demo-Halle" }, status: s, competitors: [ath(i, { order: 1, winner: extra?.w === 1 }), ath(j, { order: 2, winner: extra?.w === 2 })], details: extra?.d ?? [] });
    return { events: [{ id: "6000001", date: when(-1), name: "Demo Fight Night: Arndt vs. Brandl", shortName: "Demo Fight Night", competitions: [
      bout("4019001", 2, 3, st("post", 3, "5:00"), { w: 1, d: [{ type: { text: "Unofficial Winner Decision" } }] }),
      bout("4019002", 4, 5, st("post", 2, "2:20"), { w: 2, d: [{ type: { text: "Unofficial Winner Kotko" } }] }),
      bout("4019003", 6, 7, st("in", 2, "1:12")),
      bout("4019004", 0, 1, st("pre")),
    ] }] };
  }
  const set = (v, w, tb) => ({ value: v, winner: w, ...(tb ? { tiebreak: tb } : {}) });
  const m = (id, i, j, s, la, lb, valid = true) => ({ id, date: new Date(base + (s.type.state === "pre" ? 3 : -2) * 3600e3).toISOString(), timeValid: valid, venue: { fullName: "Demo-Stadt", court: "Centre Court" }, round: { displayName: "Quarterfinal" }, status: s,
    competitors: [ath(i, { homeAway: "home", order: 1, linescores: la, winner: s.type.completed && la.filter((x) => x.winner).length > lb.filter((x) => x.winner).length }), ath(j, { homeAway: "away", order: 2, linescores: lb, winner: s.type.completed && lb.filter((x) => x.winner).length > la.filter((x) => x.winner).length })] });
  return { events: [{ id: "900-2026", name: "Demo Open", groupings: [{ grouping: { slug: "mens-singles" }, competitions: [
    m("190001", 0, 1, st("post", 3), [set(6, true), set(3, false), set(7, true, 7)], [set(4, false), set(6, true), set(6, false, 5)]),
    m("190002", 2, 3, st("in", 2), [set(6, true), set(2, false)], [set(3, false), set(1, false)]),
    m("190003", 4, 5, st("pre"), [], [], false),
  ] }, { grouping: { slug: "mens-doubles" }, competitions: [] }] }] };
}

// TheSportsDB in der Form der echten Antworten vom 21.12.2026, mit erfundenen Namen (DEL2, OKTAGON, Boxen).
function tsdb(u, q) {
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), ts = (n, h) => `${day(n)}T${String(h).padStart(2, "0")}:30:00`;
  const ev = (id, league, name, n, h, extra) => ({ idEvent: id, idLeague: league, strEvent: name, strTimestamp: ts(n, h), strTimeLocal: `${String(h + 1).padStart(2, "0")}:30:00`, strSeason: league === "4936" ? "2026-2027" : "2026", intRound: "10", strStatus: n < 0 ? "FT" : "NS", strPostponed: "no", strVenue: "Demo-Halle", ...extra });
  const lg = q.get("id") || q.get("l");
  if (lg === "4936") {
    const games = [ev("9100001", "4936", "Demo Wölfe vs Demo Bären", -1, 17, { strHomeTeam: "Demo Wölfe", strAwayTeam: "Demo Bären", intHomeScore: "3", intAwayScore: "2", strStatus: "AOT" }),
      ev("9100002", "4936", "Demo Füchse vs Demo Adler", 0, 22, { strHomeTeam: "Demo Füchse", strAwayTeam: "Demo Adler" }), ev("9100003", "4936", "Demo Luchse vs Demo Haie", 2, 18, { strHomeTeam: "Demo Luchse", strAwayTeam: "Demo Haie" })];
    return { events: u.includes("eventsnextleague") ? [games[1]] : u.includes("eventsround") && q.get("r") === "10" ? games : [] };
  }
  if (lg === "5702") { const card = ev("9200001", "5702", "Demo Arena 7 Kraus vs Lenz", 3, 17, { strCity: "Demo-Stadt" }); return { events: u.includes("eventsnextleague") || (u.includes("eventsround") && q.get("r") === "10") ? [card] : [] }; }
  if (lg === "4445") return { events: q.get("d") === day(2) ? [ev("9300001", "4445", "Demo Brandt vs Demo Okafor", 2, 20, {})] : [] };
  return { events: [] };
}
function scoreboard(u, date) {
  if (u.includes("/mma/") || u.includes("/tennis/")) return solo(u, date);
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
  if (u.startsWith("/tsdb/")) return res.end(JSON.stringify(tsdb(u, url.searchParams)));
  if (u.includes("/tennis/") && u.endsWith("/rankings")) return res.end(JSON.stringify({ rankings: [{ ranks: FIGHTERS.map((n, i) => ({ current: i + 1, previous: i === 1 ? 4 : i + 1, points: 9000 - i * 700, athlete: { displayName: n, citizenshipCountry: "GER" } })) }] }));
  if (u.includes("/scoreboard")) return res.end(JSON.stringify(scoreboard(u, url.searchParams.get("dates") || "20261220")));
  if (u.includes("/standings")) return res.end(JSON.stringify(standings(u)));
  if (u.includes("/schedule")) return res.end(JSON.stringify(schedule(u)));
  if (u.startsWith("/rss/")) { res.setHeader("content-type", "application/rss+xml"); return res.end(u.endsWith("t3") ? rssHockey() : rss(u.endsWith("t1"))); }
  res.end(JSON.stringify({ articles: [], events: [] }));
}).listen(Number(process.env.MOCK_PORT) || 4010, () => console.log(`mock-espn auf ${Number(process.env.MOCK_PORT) || 4010}`));
