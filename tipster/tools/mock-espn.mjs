// NUR FÜR LOKALE SCREENSHOTS/TESTS. Liefert ERFUNDENE Demo-Daten mit eindeutigen Demo-Namen. Nie in Produktion einsetzen.
import http from "node:http";
const soccer = ["Demo FC Alpha", "Demo United", "Demo City", "Demo Rovers", "Demo Athletic", "Demo Town", "Demo Wanderers", "Demo Sporting"];
const nba = ["Demo Bulls", "Demo Lakers", "Demo Celtics", "Demo Nets", "Demo Suns", "Demo Heat"];
const isNba = (u) => u.includes("basketball");
const teamsFor = (u) => (isNba(u) ? nba : soccer);
const tid = (n, list) => String(list.indexOf(n) + 1);
function scoreboard(u, date) {
  const list = teamsFor(u), y = +date.slice(0, 4), m = +date.slice(4, 6) - 1, d = +date.slice(6, 8), events = [];
  for (let i = 0; i + 1 < list.length; i += 2) {
    const h = list[i], a = list[i + 1], hour = 12 + i * 2, state = i === 0 ? "post" : i === 2 ? "in" : "pre";
    const sc = (v) => (state === "pre" ? undefined : String(v));
    events.push({ id: `${date}${i}${isNba(u) ? 9 : 1}`, date: new Date(Date.UTC(y, m, d, hour, 30)).toISOString(),
      status: { displayClock: state === "in" ? "63'" : "", type: { state, completed: state === "post" } },
      competitions: [{ competitors: [
        { homeAway: "home", score: sc(isNba(u) ? 108 : 2), team: { id: tid(h, list), displayName: h } },
        { homeAway: "away", score: sc(isNba(u) ? 101 : 1), team: { id: tid(a, list), displayName: a } }] }] });
  }
  return { events };
}
function standings(u) {
  const list = teamsFor(u);
  const entries = list.map((n, i) => { const gp = 20, w = 14 - i, l = gp - w, stats = isNba(u)
    ? [["wins", w], ["losses", l], ["pointsFor", 2300 - i * 40], ["pointsAgainst", 2200 + i * 30]]
    : [["gamesPlayed", gp], ["pointsFor", 40 - i * 3], ["pointsAgainst", 18 + i * 3], ["points", 40 - i * 3], ["wins", w], ["ties", 0], ["losses", l], ["rank", i + 1]];
    return { team: { id: tid(n, list), displayName: n }, stats: stats.map(([name, value]) => ({ name, value })) }; });
  return { children: [{ standings: { entries } }] };
}
http.createServer((req, res) => {
  const url = new URL(req.url, "http://x"), u = url.pathname; res.setHeader("content-type", "application/json");
  if (u.includes("/scoreboard")) return res.end(JSON.stringify(scoreboard(u, url.searchParams.get("dates") || "20261220")));
  if (u.includes("/standings")) return res.end(JSON.stringify(standings(u)));
  res.end(JSON.stringify({ articles: [], events: [] }));
}).listen(4010, () => console.log("mock-espn auf 4010"));
