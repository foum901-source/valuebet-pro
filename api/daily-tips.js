module.exports = async (req, res) => {
  const oddsKey = process.env.ODDS_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!oddsKey) return res.status(500).json({ error: 'ODDS_API_KEY fehlt' });
  if (!geminiKey) return res.status(500).json({ error: 'GEMINI_API_KEY fehlt' });

  // 16 Kern-Ligen (Credit-Schutz). Weitere Ligen später über "Mehr Ligen".
  const sports = [
    'soccer_epl','soccer_spain_la_liga','soccer_germany_bundesliga',
    'soccer_germany_liga3','soccer_italy_serie_a','soccer_france_ligue_one',
    'soccer_uefa_champs_league','soccer_uefa_europa_league',
    'soccer_saudi_arabia_pro_league','soccer_usa_mls',
    'basketball_nba','basketball_euroleague',
    'icehockey_nhl','mma_mixed_martial_arts','boxing_boxing',
    'americanfootball_nfl'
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
        if (!outcomes.length) return;

        games.push({
          league: mapLeague(sport),
          teams: `${game.home_team} vs ${game.away_team}`,
          odds: outcomes.map(o => `${o.name} @ ${o.price.toFixed(2)}`).join(' | '),
          firstOdd: outcomes[0]?.price || 1.8,
          firstPick: outcomes[0]?.name || 'Heim'
        });
      });
    }

    if (!games.length) {
      return res.status(200).json({ tips: [], combos: [], noBets: [], summary: 'Heute keine Spiele gefunden.' });
    }

    const prompt = `Du bist ein professioneller Sport-Analyst für private Wett-Analysen (18+, keine Wettberatung).

Heutige Spiele mit Quoten:
${games.map((g, i) => `${i+1}. ${g.league}: ${g.teams} | ${g.odds}`).join('\n')}

Erstelle:
1. Mindestens 10 Einzel-Tipps (Value Bets) mit Quote, Einsatz in % und kurzer Begründung.
2. 3 Kombi-Scheine: 2er, 3er und 4er-Kombi mit Gesamtquote.
3. Eine No-Bet-Liste: Spiele, die ihr liegen lassen sollt (zu niedrige Quote oder zu unsicher).
4. Ein Tagesfazit in einem Satz.

Regeln:
- Keine Einzel-Tipps unter Quote 1.40 (außer Kombis).
- Einsatz dynamisch: 0.5% bis 3% je nach Value, aber max. 10% Tagesrisiko.
- Wenn kein Value: klar "Kein Edge – liegen lassen".

Antworte AUSSCHLIESSLICH als gültiges JSON:
{
  "tips": [
    { "league": "...", "game": "...", "pick": "...", "odd": 1.85, "stake": "1.5%", "reason": "..." }
  ],
  "combos": [
    { "name": "2er-Kombi", "legs": ["..."], "totalOdd": 2.97, "stake": "1%", "reason": "..." },
    { "name": "3er-Kombi", "legs": ["..."], "totalOdd": 4.5, "stake": "0.75%", "reason": "..." },
    { "name": "4er-Kombi", "legs": ["..."], "totalOdd": 6.2, "stake": "0.5%", "reason": "..." }
  ],
  "noBets": [
    { "game": "...", "reason": "..." }
  ],
  "summary": "..."
}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 4096, responseMimeType: "application/json" }
        })
      }
    );

    const geminiData = await geminiRes.json();
    let result = null;
    let debugError = null;

    if (geminiData.error) {
      debugError = geminiData.error.message || 'Gemini Fehler';
    } else {
      const text = geminiData.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      if (text) {
        try { result = JSON.parse(text); } catch (e) { debugError = 'JSON-Parse-Fehler'; }
      } else {
        debugError = 'Keine KI-Antwort';
      }
    }

    // Fallback: 15 Tipps + 3 Kombis + No-Bets automatisch
    if (!result || !Array.isArray(result.tips) || result.tips.length < 5) {
      const sorted = games.filter(g => g.firstOdd >= 1.4).slice(0, 15);
      result = {
        tips: sorted.map(g => ({
          league: g.league, game: g.teams, pick: g.firstPick,
          odd: g.firstOdd, stake: '1%',
          reason: 'Fallback aus verfügbaren Quoten.'
        })),
        combos: [
          {
            name: '2er-Kombi (Fallback)',
            legs: sorted.slice(0, 2).map(g => `${g.teams}: ${g.firstPick} @ ${g.firstOdd.toFixed(2)}`),
            totalOdd: +(sorted.slice(0, 2).reduce((a, g) => a * g.firstOdd, 1)).toFixed(2),
            stake: '1%', reason: 'Fallback-Kombi.'
          },
          {
            name: '3er-Kombi (Fallback)',
            legs: sorted.slice(2, 5).map(g => `${g.teams}: ${g.firstPick} @ ${g.firstOdd.toFixed(2)}`),
            totalOdd: +(sorted.slice(2, 5).reduce((a, g) => a * g.firstOdd, 1)).toFixed(2),
            stake: '0.75%', reason: 'Fallback-Kombi.'
          }
        ],
        noBets: games.filter(g => g.firstOdd < 1.3).slice(0, 5).map(g => ({
          game: g.teams, reason: 'Quote zu niedrig für Value.'
        })),
        summary: debugError ? `KI-Hinweis: ${debugError}` : 'Tagesplan automatisch erstellt.'
      };
    }

    return res.status(200).json({ ...result, totalGames: games.length, debug: debugError, updated: new Date().toISOString() });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

function mapLeague(sport) {
  const map = {
    'soccer_epl':'Premier League','soccer_spain_la_liga':'La Liga',
    'soccer_germany_bundesliga':'Bundesliga','soccer_germany_liga3':'3. Liga',
    'soccer_italy_serie_a':'Serie A','soccer_france_ligue_one':'Ligue 1',
    'soccer_uefa_champs_league':'Champions League','soccer_uefa_europa_league':'Europa League',
    'soccer_saudi_arabia_pro_league':'Saudi League','soccer_usa_mls':'MLS',
    'basketball_nba':'NBA','basketball_euroleague':'EuroLeague',
    'icehockey_nhl':'NHL','mma_mixed_martial_arts':'UFC',
    'boxing_boxing':'Boxen','americanfootball_nfl':'NFL'
  };
  return map[sport] || sport;
}