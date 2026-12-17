module.exports = async (req, res) => {
  const apiKey = process.env.ODDS_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'ODDS_API_KEY fehlt' });

  const sports = [
    // Fußball
    { key: 'soccer_epl', league: 'Premier League', sport: 'Fußball' },
    { key: 'soccer_spain_la_liga', league: 'La Liga', sport: 'Fußball' },
    { key: 'soccer_germany_bundesliga', league: 'Bundesliga', sport: 'Fußball' },
    { key: 'soccer_germany_liga3', league: '3. Liga', sport: 'Fußball' },
    { key: 'soccer_italy_serie_a', league: 'Serie A', sport: 'Fußball' },
    { key: 'soccer_france_ligue_one', league: 'Ligue 1', sport: 'Fußball' },
    { key: 'soccer_uefa_champs_league', league: 'Champions League', sport: 'Fußball' },
    { key: 'soccer_uefa_europa_league', league: 'Europa League', sport: 'Fußball' },
    { key: 'soccer_saudi_arabia_pro_league', league: 'Saudi Pro League', sport: 'Fußball' },
    { key: 'soccer_usa_mls', league: 'MLS', sport: 'Fußball' },
    // Basketball
    { key: 'basketball_nba', league: 'NBA', sport: 'Basketball' },
    { key: 'basketball_euroleague', league: 'EuroLeague', sport: 'Basketball' },
    // Eishockey
    { key: 'icehockey_nhl', league: 'NHL', sport: 'Eishockey' },
    { key: 'icehockey_sweden_hockey_league', league: 'SHL', sport: 'Eishockey' },
    // Kampfsport
    { key: 'mma_mixed_martial_arts', league: 'UFC / MMA', sport: 'Kampfsport' },
    { key: 'boxing_boxing', league: 'Boxen', sport: 'Kampfsport' },
    // Weitere
    { key: 'americanfootball_nfl', league: 'NFL', sport: 'Football' },
    { key: 'tennis_atp', league: 'ATP Tennis', sport: 'Tennis' }
  ];

  try {
    const results = await Promise.allSettled(
      sports.map(async (s) => {
        const url = `https://api.the-odds-api.com/v4/sports/${s.key}/odds/?apiKey=${apiKey}&regions=eu,uk&markets=h2h&oddsFormat=decimal`;
        const r = await fetch(url);
        if (!r.ok) return [];
        const data = await r.json();

        return data.map(game => {
          // Beste Quote pro Outcome über alle Buchmacher finden + Durchschnitt berechnen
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
            return {
              name: o.name,
              price: +o.price.toFixed(2),
              avg: +avg.toFixed(2),
              bookmaker: o.bookmaker,
              valuePct: +valuePct.toFixed(1),
              implied: +((1 / o.price) * 100).toFixed(1)
            };
          });

          const maxValue = outcomes.reduce((m, o) => Math.max(m, o.valuePct), 0);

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

    let allGames = results
      .filter(r => r.status === 'fulfilled')
      .flatMap(r => r.value);

    // Nach Value sortieren, dann nach Zeit
    allGames.sort((a, b) => b.maxValue - a.maxValue || new Date(a.commence) - new Date(b.commence));

    return res.status(200).json({
      count: allGames.length,
      games: allGames,
      updated: new Date().toISOString()
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};