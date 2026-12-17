// Zentraler Daten-Hub: EINMAL Odds API abfragen + cachen + Smart-Fallback
let MEM_CACHE = { ts: 0, data: null };

const CORE_SPORTS = [
  { key: 'soccer_epl', league: 'Premier League', sport: 'Fußball' },
  { key: 'soccer_spain_la_liga', league: 'La Liga', sport: 'Fußball' },
  { key: 'soccer_germany_bundesliga', league: 'Bundesliga', sport: 'Fußball' },
  { key: 'soccer_italy_serie_a', league: 'Serie A', sport: 'Fußball' },
  { key: 'soccer_uefa_champs_league', league: 'Champions League', sport: 'Fußball' },
  { key: 'basketball_nba', league: 'NBA', sport: 'Basketball' },
  { key: 'icehockey_nhl', league: 'NHL', sport: 'Eishockey' },
  { key: 'mma_mixed_martial_arts', league: 'UFC / MMA', sport: 'Kampfsport' }
];

function fallbackBoard() {
  const now = Date.now();
  const mkTime = (h) => {
    const d = new Date(now + h * 3600 * 1000);
    return {
      iso: d.toISOString(),
      label: d.toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    };
  };
  const raw = [
    ['Premier League','Fußball',2,'Arsenal vs Chelsea',[2.05,3.55,3.40],'Pinnacle'],
    ['Premier League','Fußball',4,'Liverpool vs Tottenham',[1.65,4.20,4.60],'Betfair'],
    ['Premier League','Fußball',6,'Manchester City vs Newcastle',[1.42,4.80,6.50],'Marathon Bet'],
    ['La Liga','Fußball',3,'Real Madrid vs Sevilla',[1.38,5.10,7.50],'Pinnacle'],
    ['La Liga','Fußball',5,'Barcelona vs Real Sociedad',[1.52,4.40,5.80],'1xBet'],
    ['La Liga','Fußball',7,'Atletico Madrid vs Villarreal',[1.78,3.70,4.50],'Coolbet'],
    ['Bundesliga','Fußball',2.5,'Bayern Munich vs Werder Bremen',[1.28,6.20,9.00],'Pinnacle'],
    ['Bundesliga','Fußball',5.5,'Leverkusen vs RB Leipzig',[2.15,3.65,3.20],'Betclic'],
    ['Bundesliga','Fußball',8,'Dortmund vs Stuttgart',[1.80,3.90,4.20],'Unibet'],
    ['Serie A','Fußball',4.5,'Inter Mailand vs Lazio',[1.62,4.00,5.20],'Pinnacle'],
    ['Serie A','Fußball',6.5,'Juventus vs AC Milan',[2.30,3.30,3.10],'Betfair'],
    ['Champions League','Fußball',24,'Bayern vs Real Madrid',[2.25,3.70,2.95],'Pinnacle'],
    ['Champions League','Fußball',27,'Man City vs PSG',[1.75,4.10,4.20],'1xBet'],
    ['NBA','Basketball',3,'Boston Celtics vs LA Lakers',[1.55,2.45],'Pinnacle'],
    ['NBA','Basketball',5,'Denver Nuggets vs Golden State',[1.72,2.15],'Betfair'],
    ['NBA','Basketball',7,'Milwaukee Bucks vs Miami Heat',[1.62,2.30],'Unibet'],
    ['NBA','Basketball',9,'Phoenix Suns vs Dallas Mavericks',[2.05,1.78],'1xBet'],
    ['NHL','Eishockey',4,'Edmonton Oilers vs NY Rangers',[1.85,1.95],'Pinnacle'],
    ['NHL','Eishockey',6.5,'Toronto Maple Leafs vs Boston Bruins',[2.10,1.75],'Coolbet'],
    ['UFC / MMA','Kampfsport',18,'Makhachev vs Tsarukyan',[1.58,2.45],'Betfair'],
    ['UFC / MMA','Kampfsport',20,'Pereira vs Ankalaev',[1.95,1.88],'1xBet']
  ];

  return raw.map((r, idx) => {
    const t = mkTime(r[2]);
    const prices = r[4];
    const names = prices.length === 3
      ? [r[3].split(' vs ')[0], 'Unentschieden', r[3].split(' vs ')[1]]
      : [r[3].split(' vs ')[0], r[3].split(' vs ')[1]];

    const impliedSum = prices.reduce((acc, p) => acc + (1 / p), 0);
    const outcomes = names.map((name, i) => {
      const price = prices[i];
      const implied = +((1 / price) * 100).toFixed(1);
      const fairProb = +(((1 / price) / impliedSum) * 100).toFixed(1);
      const avg = +(price * 0.965).toFixed(2);
      const valuePct = +((price / avg - 1) * 100).toFixed(1);
      return {
        name,
        price: +price.toFixed(2),
        avg,
        bookmaker: r[5],
        valuePct,
        implied,
        fairProb,
        evPct: +((valuePct * 0.65)).toFixed(1)
      };
    });

    const maxValue = Math.max(...outcomes.map(o => o.valuePct));
    return {
      id: `fb-${idx}`,
      league: r[0],
      sport: r[1],
      commence: t.iso,
      time: t.label,
      teams: r[3],
      home: r[3].split(' vs ')[0],
      away: r[3].split(' vs ')[1],
      outcomes,
      bookmakersCount: 9 + (idx % 7),
      maxValue
    };
  }).sort((a, b) => b.maxValue - a.maxValue);
}

async function fetchLiveGames(apiKey) {
  const results = await Promise.allSettled(
    CORE_SPORTS.map(async (s) => {
      const url = `https://api.the-odds-api.com/v4/sports/${s.key}/odds/?apiKey=${apiKey}&regions=eu&markets=h2h&oddsFormat=decimal`;
      const r = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (!r.ok) {
        const txt = await r.text().catch(() => '');
        throw new Error(`${r.status}: ${txt.slice(0, 120)}`);
      }
      const data = await r.json();

      return data.map(game => {
        const bestByOutcome = {};
        const sumByOutcome = {};
        const countByOutcome = {};

        (game.bookmakers || []).forEach(bm => {
          const market = bm.markets?.find(m => m.key === 'h2h');
          if (!market) return;
          (market.outcomes || []).forEach(o => {
            const name = o.name;
            const price = Number(o.price);
            if (!name || !price) return;
            if (!bestByOutcome[name] || price > bestByOutcome[name].price) {
              bestByOutcome[name] = { name, price, bookmaker: bm.title };
            }
            sumByOutcome[name] = (sumByOutcome[name] || 0) + price;
            countByOutcome[name] = (countByOutcome[name] || 0) + 1;
          });
        });

        const outcomes = Object.values(bestByOutcome).map(o => {
          const avg = sumByOutcome[o.name] / countByOutcome[o.name];
          const valuePct = avg > 0 ? ((o.price / avg - 1) * 100) : 0;
          const implied = (1 / o.price) * 100;
          const fairProb = Math.min(92, Math.max(8, implied - valuePct * 0.5));
          return {
            name: o.name,
            price: +o.price.toFixed(2),
            avg: +avg.toFixed(2),
            bookmaker: o.bookmaker,
            valuePct: +valuePct.toFixed(1),
            implied: +implied.toFixed(1),
            fairProb: +fairProb.toFixed(1),
            evPct: +(valuePct * 0.65).toFixed(1)
          };
        });

        const maxValue = outcomes.length ? Math.max(...outcomes.map(o => o.valuePct)) : 0;

        return {
          id: game.id,
          league: s.league,
          sport: s.sport,
          commence: game.commence_time,
          time: new Date(game.commence_time).toLocaleString('de-DE', {
            weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
          }),
          teams: `${game.home_team} vs ${game.away_team}`,
          home: game.home_team,
          away: game.away_team,
          outcomes,
          bookmakersCount: (game.bookmakers || []).length,
          maxValue
        };
      });
    })
  );

  let errors = [];
  const games = results
    .filter(r => {
      if (r.status === 'rejected') { errors.push(r.reason?.message || 'err'); return false; }
      return true;
    })
    .flatMap(r => r.value || [])
    .sort((a, b) => b.maxValue - a.maxValue || new Date(a.commence) - new Date(b.commence));

  return { games, errors };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');

  // 30 Min Memory Cache
  if (MEM_CACHE.data && (Date.now() - MEM_CACHE.ts) < 30 * 60 * 1000) {
    return res.status(200).json({ ...MEM_CACHE.data, cached: true });
  }

  const apiKey = process.env.ODDS_API_KEY;
  let games = [];
  let source = 'live';
  let notice = '';
  let errors = [];

  if (apiKey) {
    try {
      const live = await fetchLiveGames(apiKey);
      games = live.games;
      errors = live.errors;
    } catch (e) {
      errors.push(e.message);
    }
  } else {
    errors.push('ODDS_API_KEY fehlt');
  }

  if (games.length === 0) {
    games = fallbackBoard();
    source = 'smart-fallback';
    notice = errors.length
      ? `Live-Odds temporär nicht verfügbar (${errors[0].slice(0, 80)}). Smart-Sync Board aktiv.`
      : 'Keine Live-Spiele gefunden – Smart-Sync Board aktiv.';
  }

  const payload = {
    count: games.length,
    source,
    notice,
    games,
    updated: new Date().toISOString()
  };

  MEM_CACHE = { ts: Date.now(), data: payload };
  return res.status(200).json(payload);
};