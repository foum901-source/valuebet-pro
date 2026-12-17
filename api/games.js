module.exports = async (req, res) => {
  const apiKey = process.env.ODDS_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'ODDS_API_KEY fehlt' });

  const sports = [
    'soccer_epl',
    'soccer_spain_la_liga',
    'soccer_germany_bundesliga',
    'soccer_germany_liga3',
    'soccer_italy_serie_a',
    'soccer_france_ligue_one',
    'soccer_uefa_champs_league',
    'soccer_uefa_europa_league',
    'soccer_saudi_arabia_pro_league',
    'soccer_usa_mls',
    'basketball_nba',
    'basketball_euroleague',
    'icehockey_nhl',
    'icehockey_sweden_hockey_league',
    'mma_mixed_martial_arts',
    'boxing_boxing',
    'americanfootball_nfl',
    'tennis_atp',
    'tennis_wta',
    'handball_germany_bundesliga'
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
    'soccer_italy_serie_a': 'Serie A',
    'soccer_france_ligue_one': 'Ligue 1',
    'soccer_uefa_champs_league': 'Champions League',
    'soccer_uefa_europa_league': 'Europa League',
    'soccer_saudi_arabia_pro_league': 'Saudi League',
    'soccer_usa_mls': 'MLS',
    'basketball_nba': 'NBA',
    'basketball_euroleague': 'EuroLeague',
    'icehockey_nhl': 'NHL',
    'icehockey_sweden_hockey_league': 'SHL',
    'mma_mixed_martial_arts': 'UFC',
    'boxing_boxing': 'Boxen',
    'americanfootball_nfl': 'NFL',
    'tennis_atp': 'Tennis ATP',
    'tennis_wta': 'Tennis WTA',
    'handball_germany_bundesliga': 'Handball Bundesliga'
  };
  return map[sport] || sport;
}