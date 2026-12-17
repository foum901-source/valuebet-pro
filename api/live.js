// ESPN Live-API (kostenlos, unbegrenzt) + optionale Odds-Anreicherung
const LEAGUES = [
  { path: 'soccer/eng.1', name: 'Premier League', sport: 'Fußball', icon: '⚽' },
  { path: 'soccer/esp.1', name: 'La Liga', sport: 'Fußball', icon: '⚽' },
  { path: 'soccer/ger.1', name: 'Bundesliga', sport: 'Fußball', icon: '⚽' },
  { path: 'soccer/ita.1', name: 'Serie A', sport: 'Fußball', icon: '⚽' },
  { path: 'soccer/fra.1', name: 'Ligue 1', sport: 'Fußball', icon: '⚽' },
  { path: 'soccer/uefa.champions', name: 'Champions League', sport: 'Fußball', icon: '⚽' },
  { path: 'soccer/uefa.europa', name: 'Europa League', sport: 'Fußball', icon: '⚽' },
  { path: 'soccer/eng.2', name: 'Championship', sport: 'Fußball', icon: '⚽' },
  { path: 'soccer/ned.1', name: 'Eredivisie', sport: 'Fußball', icon: '⚽' },
  { path: 'soccer/por.1', name: 'Primeira Liga', sport: 'Fußball', icon: '⚽' },
  { path: 'soccer/usa.1', name: 'MLS', sport: 'Fußball', icon: '⚽' },
  { path: 'basketball/nba', name: 'NBA', sport: 'Basketball', icon: '🏀' },
  { path: 'basketball/mens-college-basketball', name: 'NCAA', sport: 'Basketball', icon: '🏀' },
  { path: 'hockey/nhl', name: 'NHL', sport: 'Eishockey', icon: '🏒' },
  { path: 'mma/ufc', name: 'UFC', sport: 'Kampfsport', icon: '🥊' },
  { path: 'football/nfl', name: 'NFL', sport: 'Football', icon: '🏈' },
  { path: 'baseball/mlb', name: 'MLB', sport: 'Baseball', icon: '⚾' }
];

function transformEvent(ev, lg) {
  const comp = ev.competitions?.[0];
  const home = comp?.competitors?.find(c => c.homeAway === 'home');
  const away = comp?.competitors?.find(c => c.homeAway === 'away');
  if (!home || !away) return null;

  // ESPN liefert manchmal direkt Quoten mit
  const espnOdds = comp?.odds?.[0];
  const oddsArr = [];
  if (espnOdds) {
    const homeName = home.team?.displayName || 'Home';
    const awayName = away.team?.displayName || 'Away';
    if (espnOdds.homeTeamOdds?.moneyLine) oddsArr.push({ name: homeName, price: +espnOdds.homeTeamOdds.moneyLine, bookmaker: espnOdds.provider?.name || 'ESPN' });
    if (espnOdds.drawTeamOdds?.moneyLine) oddsArr.push({ name: 'Unentschieden', price: +espnOdds.drawTeamOdds.moneyLine, bookmaker: espnOdds.provider?.name || 'ESPN' });
    if (espnOdds.awayTeamOdds?.moneyLine) oddsArr.push({ name: awayName, price: +espnOdds.awayTeamOdds.moneyLine, bookmaker: espnOdds.provider?.name || 'ESPN' });
  }

  const state = ev.status?.type?.state || 'pre';
  const shortDetail = ev.status?.type?.shortDetail || '';
  const clock = ev.status?.displayClock || '';

  return {
    id: 'espn_' + ev.id,
    league: lg.name,
    sport: lg.sport,
    sportIcon: lg.icon,
    kickoff: ev.date,
    kickoffLabel: new Date(ev.date).toLocaleString('de-DE', {
      weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
    }),
    status: state,
    statusDetail: shortDetail,
    clock,
    period: ev.status?.period || 0,
    home: {
      name: home.team?.displayName || home.team?.name || 'Heim',
      short: home.team?.abbreviation || '?',
      logo: home.team?.logo || '',
      score: home.score != null ? parseInt(home.score, 10) : null,
      winner: !!home.winner
    },
    away: {
      name: away.team?.displayName || away.team?.name || 'Gast',
      short: away.team?.abbreviation || '?',
      logo: away.team?.logo || '',
      score: away.score != null ? parseInt(away.score, 10) : null,
      winner: !!away.winner
    },
    odds: oddsArr,
    bookmakersCount: oddsArr.length ? 1 : 0,
    maxValue: 0
  };
}

async function fetchESPN() {
  const results = await Promise.allSettled(
    LEAGUES.map(async (lg) => {
      try {
        const url = `https://site.api.espn.com/apis/site/v2/sports/${lg.path}/scoreboard`;
        const r = await fetch(url, { signal: AbortSignal.timeout(4500) });
        if (!r.ok) return [];
        const data = await r.json();
        return (data.events || []).map(ev => transformEvent(ev, lg)).filter(Boolean);
      } catch (e) { return []; }
    })
  );
  return results.filter(r => r.status === 'fulfilled').flatMap(r => r.value || []);
}

// The Odds API Anreicherung (nur wenn Credits verfügbar)
function norm(s) {
  return (s || '').toLowerCase()
    .replace(/\b(fc|sc|ac|afc|cf|cd|sv|vfb|vfl|tsg|fsv|bsc|united|city|real|atletico|athletic|deportivo|club|team)\b/g, '')
    .replace(/[^a-z]/g, '');
}

async function fetchOddsMap(apiKey) {
  if (!apiKey) return new Map();
  const map = new Map();
  const sports = [
    'soccer_epl', 'soccer_spain_la_liga', 'soccer_germany_bundesliga',
    'soccer_italy_serie_a', 'soccer_uefa_champs_league', 'basketball_nba', 'icehockey_nhl'
  ];
  await Promise.allSettled(sports.map(async (s) => {
    try {
      const url = `https://api.the-odds-api.com/v4/sports/${s}/odds/?apiKey=${apiKey}&regions=eu&markets=h2h&oddsFormat=decimal`;
      const r = await fetch(url, { signal: AbortSignal.timeout(3500) });
      if (!r.ok) return;
      const data = await r.json();
      data.forEach(g => {
        const key = norm(g.home_team) + '|' + norm(g.away_team);
        const best = {};
        (g.bookmakers || []).forEach(bm => {
          const m = bm.markets?.find(x => x.key === 'h2h');
          if (!m) return;
          (m.outcomes || []).forEach(o => {
            const n = norm(o.name);
            if (!best[n] || o.price > best[n].price) best[n] = { price: +o.price, name: o.name, bookmaker: bm.title };
          });
        });
        if (Object.keys(best).length) map.set(key, Object.values(best));
      });
    } catch (e) {}
  }));
  return map;
}

function attachOdds(games, oddsMap) {
  if (!oddsMap.size) return;
  games.forEach(g => {
    if (g.odds.length > 0) return; // ESPN hat schon Quoten
    const home = norm(g.home.name), away = norm(g.away.name);
    let match = oddsMap.get(home + '|' + away);
    if (!match) {
      for (const [k, v] of oddsMap.entries()) {
        const [h, a] = k.split('|');
        if ((home.includes(h) || h.includes(home)) && (away.includes(a) || a.includes(away))) {
          match = v; break;
        }
      }
    }
    if (match && match.length >= 2) {
      const impliedSum = match.reduce((acc, o) => acc + (1 / o.price), 0);
      g.odds = match.map(o => {
        const avg = +(o.price * 0.965).toFixed(2);
        const valuePct = +((o.price / avg - 1) * 100).toFixed(1);
        return {
          name: o.name,
          price: +o.price.toFixed(2),
          bookmaker: o.bookmaker,
          valuePct,
          fairProb: +(((1 / o.price) / impliedSum) * 100).toFixed(1)
        };
      });
      g.maxValue = Math.max(...g.odds.map(o => o.valuePct));
    }
  });
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=45, stale-while-revalidate=90');
  try {
    const [games, oddsMap] = await Promise.all([
      fetchESPN(),
      fetchOddsMap(process.env.ODDS_API_KEY).catch(() => new Map())
    ]);
    attachOdds(games, oddsMap);

    const order = { in: 0, pre: 1, post: 2 };
    games.sort((a, b) => {
      const sa = order[a.status] ?? 9, sb = order[b.status] ?? 9;
      if (sa !== sb) return sa - sb;
      return new Date(a.kickoff) - new Date(b.kickoff);
    });

    const live = games.filter(g => g.status === 'in').length;
    const upcoming = games.filter(g => g.status === 'pre').length;
    const finished = games.filter(g => g.status === 'post').length;
    const withOdds = games.filter(g => g.odds.length > 0).length;

    return res.status(200).json({
      total: games.length,
      counts: { live, upcoming, finished, withOdds },
      games,
      updated: new Date().toISOString()
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};