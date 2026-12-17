module.exports = async (req, res) => {
  const apiKey = process.env.ODDS_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'ODDS_API_KEY fehlt' });

  const sports = [
    'soccer_epl',
    'soccer_spain_la_liga',
    'soccer_germany_bundesliga',
    'soccer_germany_liga3',
    'basketball_nba',
    'icehockey_nhl',
    'mma_mixed_martial_arts',
    'boxing_boxing'
  ];

  try {
    const allGames = [];

    for (const sport of sports) {
      const url = `https://api.the-odds-api.com/v4/sports/${sport}/odds/?apiKey=${apiKey}&regions=eu&markets=h2h&oddsFormat=decimal`;
      const r = await fetch(url);
      if (!r.ok) continue;
      const data = await r.json();

      data.forEach(game => {
        const bookmaker = game.bookmakers?.[0];
        const outcomes = bookmaker?.markets?.[0]?.outcomes || [];

        allGames.push({
          id: game.id,
          league: mapLeague(sport),
          sport: game.sport_title,
          time: new Date(game.commence_time).toLocaleString('de-DE', {
            weekday: 'short', hour: '2-digit', minute: '2-digit'
          }),
          teams: `${game.home_team} vs ${game.away_team}`,
          home: game.home_team,
          away: game.away_team,
          odds: outcomes.map(o => ({ name: o.name, price: o.price })),
          bookmaker: bookmaker?.title || 'N/A'
        });
      });
    }

    return res.status(200).json({ games: allGames, updated: new Date().toISOString() });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

function mapLeague(sport) {
  const map = {
    'soccer_epl': 'Premier League',
    'soccer_spain_la_liga': 'La Liga',
    'soccer_germany_bundesliga': 'Bundesliga',
    'soccer_germany_liga3': '3. Liga',
    'basketball_nba': 'NBA',
    'icehockey_nhl': 'NHL / Eishockey',
    'mma_mixed_martial_arts': 'UFC',
    'boxing_boxing': 'Boxen'
  };
  return map[sport] || sport;
}