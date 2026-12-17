module.exports = async (req, res) => {
  const oddsKey = process.env.ODDS_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!oddsKey) return res.status(500).json({ error: 'ODDS_API_KEY fehlt' });
  if (!geminiKey) return res.status(500).json({ error: 'GEMINI_API_KEY fehlt' });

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
    const games = [];

    for (const sport of sports) {
      const url = `https://api.the-odds-api.com/v4/sports/${sport}/odds/?apiKey=${oddsKey}&regions=eu&markets=h2h&oddsFormat=decimal`;
      const r = await fetch(url);
      if (!r.ok) continue;
      const data = await r.json();

      data.slice(0, 3).forEach(game => {
        const bookmaker = game.bookmakers?.[0];
        const outcomes = bookmaker?.markets?.[0]?.outcomes || [];
        if (outcomes.length === 0) return;

        games.push({
          league: mapLeague(sport),
          teams: `${game.home_team} vs ${game.away_team}`,
          odds: outcomes.map(o => `${o.name} @ ${o.price.toFixed(2)}`).join(' | '),
          firstOdd: outcomes[0]?.price || 1.80,
          firstPick: outcomes[0]?.name || 'Heim'
        });
      });
    }

    if (games.length === 0) {
      return res.status(200).json({ tips: [], combos: [], summary: 'Heute keine Spiele gefunden.' });
    }

    const prompt = `Du bist ein professioneller Sport-Analyst für private Wett-Analysen (18+, keine Wettberatung).

Heutige Spiele mit Quoten:
${games.map((g, i) => `${i+1}. ${g.league}: ${g.teams} | ${g.odds}`).join('\n')}

Aufgaben:
1. Wähle die TOP 3 Value Bets (Einzelwetten) aus.
2. Erstelle 2 Kombi-Scheine: eine 2er-Kombi und eine 3er-Kombi.
3. Gib ein Tagesfazit in einem Satz.

Regeln:
- Nur Spiele mit echtem Value
- Max 2% Bankroll-Einsatz pro Einzel-Tipp
- Kombis: max 1% Bankroll

Antworte AUSSCHLIESSLICH als gültiges JSON in exakt diesem Format:
{
  "tips": [
    { "league": "...", "game": "...", "pick": "...", "odd": 1.85, "stake": "1.5%", "reason": "..." }
  ],
  "combos": [
    { "name": "2er-Kombi", "legs": ["Spiel 1: Pick @ 1.80", "Spiel 2: Pick @ 1.65"], "totalOdd": 2.97, "stake": "1%", "reason": "..." },
    { "name": "3er-Kombi", "legs": ["...", "...", "..."], "totalOdd": 4.50, "stake": "0.5%", "reason": "..." }
  ],
  "summary": "Ein Satz Tagesfazit"
}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 2048,
            responseMimeType: "application/json"
          }
        })
      }
    );

    const geminiData = await geminiRes.json();

    let result = null;
    let debugError = null;

    if (geminiData.error) {
      debugError = geminiData.error.message || JSON.stringify(geminiData.error);
    } else {
      const candidate = geminiData.candidates?.[0];
      const finishReason = candidate?.finishReason;
      const text = candidate?.content?.parts?.map(p => p.text || '').join('') || '';

      if (text) {
        try {
          result = JSON.parse(text);
        } catch (e) {
          debugError = 'JSON-Parse-Fehler: ' + e.message;
        }
      } else {
        debugError = 'Keine KI-Antwort (finishReason: ' + (finishReason || 'unbekannt') + ')';
      }
    }

    // Fallback, falls Gemini nichts Brauchbares geliefert hat
    if (!result || !Array.isArray(result.tips) || result.tips.length === 0) {
      const top = games.slice(0, 3);
      result = {
        tips: top.map(g => ({
          league: g.league,
          game: g.teams,
          pick: g.firstPick,
          odd: g.firstOdd,
          stake: '1%',
          reason: 'Automatisch aus den besten verfügbaren Quoten (KI-Fallback).'
        })),
        combos: [
          {
            name: '2er-Kombi (Fallback)',
            legs: top.slice(0, 2).map(g => `${g.teams}: ${g.firstPick} @ ${g.firstOdd.toFixed(2)}`),
            totalOdd: +(top.slice(0, 2).reduce((acc, g) => acc * g.firstOdd, 1)).toFixed(2),
            stake: '1%',
            reason: 'Fallback-Kombi, da KI keine Antwort lieferte.'
          }
        ],
        summary: debugError
          ? `KI-Hinweis: ${debugError}`
          : (result?.summary || 'Tagesplan automatisch erstellt.')
      };
    }

    return res.status(200).json({
      ...result,
      totalGames: games.length,
      debug: debugError,
      updated: new Date().toISOString()
    });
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