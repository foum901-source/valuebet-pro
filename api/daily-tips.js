// KI-Tagesplan basierend auf /api/live (echte Spiele mit Odds)
function mapSport(sport) { return sport || 'Fußball'; }

function buildDeterministicTips(games) {
  const flat = [];
  games.forEach(g => {
    if (!g.odds || g.odds.length < 2) return;
    g.odds.forEach(o => {
      if (o.price < 1.35 || o.price > 4.50) return;
      flat.push({
        league: g.league,
        sport: g.sport,
        game: `${g.home.name} vs ${g.away.name}`,
        pick: o.name,
        odd: +o.price.toFixed(2),
        stake: o.valuePct >= 3 ? '2.5%' : (o.valuePct >= 1.5 ? '2.0%' : '1.5%'),
        confidence: Math.min(94, Math.max(58, Math.round(62 + (o.valuePct || 0) * 4))),
        valuePct: +(o.valuePct || 0).toFixed(1),
        reason: `Quote ${o.price.toFixed(2)} bei ${o.bookmaker || 'Best-Buchmacher'}${o.valuePct > 0 ? ` (+${o.valuePct}% Value)` : ''}. Faire Wahrscheinlichkeit ~${o.fairProb || 50}%.`,
        kickoff: g.kickoffLabel,
        live: g.status === 'in'
      });
    });
  });

  flat.sort((a, b) => (b.valuePct - a.valuePct) || (b.confidence - a.confidence));
  let tips = flat.slice(0, 16);

  // Auffüllen mit soliden Favoriten, falls < 15
  if (tips.length < 15) {
    const used = new Set(tips.map(t => t.game + '|' + t.pick));
    games.forEach(g => {
      if (tips.length >= 15) return;
      if (!g.odds || g.odds.length < 2) return;
      g.odds.forEach(o => {
        if (tips.length >= 15) return;
        const key = `${g.home.name} vs ${g.away.name}|${o.name}`;
        if (used.has(key)) return;
        if (o.price < 1.30 || o.price > 6.00) return;
        used.add(key);
        tips.push({
          league: g.league, sport: g.sport,
          game: `${g.home.name} vs ${g.away.name}`,
          pick: o.name, odd: +o.price.toFixed(2), stake: '1.0%',
          confidence: 60, valuePct: +(o.valuePct || 0).toFixed(1),
          reason: `Solider Markt-Pick @ ${o.price.toFixed(2)} (${o.bookmaker || 'Buchmacher'}).`,
          kickoff: g.kickoffLabel, live: g.status === 'in'
        });
      });
    });
  }

  // 4 Kombis (2er, 3er, 4er, 5er)
  const pool = tips.slice(0, 10);
  const mk = (n, name, stake) => {
    const sel = pool.slice(0, n);
    if (sel.length < n) return null;
    const total = sel.reduce((a, x) => a * x.odd, 1);
    return {
      name,
      legs: sel.map(x => `${x.game} – ${x.pick} @ ${x.odd.toFixed(2)}`),
      totalOdd: +total.toFixed(2),
      stake,
      reason: `KI-Systemschein aus ${n} Value-Picks (Ø Quote ${(total ** (1/n)).toFixed(2)}).`
    };
  };
  const combos = [
    mk(2, '2er-Bank-Kombi', '1.5%'),
    mk(3, '3er-Value-Kombi', '1.0%'),
    mk(4, '4er-Power-Kombi', '0.75%'),
    mk(5, '5er-High-Yield', '0.5%')
  ].filter(Boolean);

  // No-Bets: Spiele mit engen Quoten (kein klarer Edge)
  const noBets = games
    .filter(g => g.odds && g.odds.length >= 2 && (g.maxValue || 0) < 1.2 && g.status === 'pre')
    .slice(0, 6)
    .map(g => ({
      game: `${g.home.name} vs ${g.away.name}`,
      league: g.league,
      reason: `Enger Markt (max. Value ${(g.maxValue || 0).toFixed(1)}%). Kein klarer Edge – liegen lassen.`
    }));

  const avgOdd = tips.length ? (tips.reduce((a, b) => a + b.odd, 0) / tips.length) : 1.8;
  const best = tips[0];
  const summary = best
    ? `Tagesfokus: ${tips.length} Value-Picks (Ø Quote ${avgOdd.toFixed(2)}). Top-Edge bei ${best.game} (${best.pick} @ ${best.odd.toFixed(2)}${best.valuePct > 0 ? `, +${best.valuePct}%` : ''}). ${combos.length} Kombi-Scheine, ${noBets.length} No-Bets.`
    : 'Heute keine Value-Picks mit klaren Quoten verfügbar.';

  return { tips, combos, noBets, summary };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
  const geminiKey = process.env.GEMINI_API_KEY;

  try {
    const proto = req.headers['x-forwarded-proto'] || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'www.maisonsone.com';

    const lr = await fetch(`${proto}://${host}/api/live`, { signal: AbortSignal.timeout(7000) });
    const liveData = await lr.json();
    const games = (liveData.games || []).filter(g => g.odds && g.odds.length >= 2);

    if (games.length === 0) {
      return res.status(200).json({
        tips: [], combos: [], noBets: [],
        summary: 'Keine Spiele mit verfügbaren Quoten gefunden. Prüfe die Ligen oder versuche es später erneut.',
        dataSource: 'empty',
        totalGamesScanned: 0,
        updated: new Date().toISOString()
      });
    }

    const fallback = buildDeterministicTips(games);
    let result = fallback;
    let aiUsed = false;
    let debug = null;

    if (geminiKey) {
      try {
        const compact = games.slice(0, 25).map((g, i) =>
          `${i + 1}. [${g.league}/${g.sport}] ${g.home.name} vs ${g.away.name} | ${g.odds.map(o => `${o.name}@${o.price.toFixed(2)}`).join(' / ')}`
        ).join('\n');

        const prompt = `Du bist Value-Betting-Analyst (18+, private Analyse, keine Wettberatung).

Spiele mit Best-Quoten:
${compact}

Erstelle ein Tages-Dossier als JSON:
{
  "tips":[{"league":"","sport":"","game":"","pick":"","odd":1.85,"stake":"1.5%","confidence":80,"reason":"","valuePct":2.1}],
  "combos":[{"name":"2er-Kombi","legs":["..."],"totalOdd":2.9,"stake":"1%","reason":""}],
  "noBets":[{"game":"","reason":""}],
  "summary":""
}

Regeln:
- Mindestens 12 Einzel-Tipps (Quoten 1.35–4.50, Value fokussiert)
- 3 Kombis (2er/3er/4er)
- 4 No-Bet-Warnungen
- Konfidenz 55–94
- Deutsch, präzise, kein Blabla`;

        const gr = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.25, maxOutputTokens: 4096, responseMimeType: 'application/json' }
            }),
            signal: AbortSignal.timeout(7000)
          }
        );
        const gd = await gr.json();
        const txt = gd.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
        if (txt) {
          const parsed = JSON.parse(txt);
          if (Array.isArray(parsed.tips) && parsed.tips.length >= 6) {
            const merged = [...parsed.tips];
            fallback.tips.forEach(ft => {
              if (merged.length < 15 && !merged.some(x => x.game === ft.game && x.pick === ft.pick)) {
                merged.push(ft);
              }
            });
            result = {
              tips: merged.slice(0, 18),
              combos: parsed.combos?.length >= 2 ? parsed.combos : fallback.combos,
              noBets: parsed.noBets?.length ? parsed.noBets : fallback.noBets,
              summary: parsed.summary || fallback.summary
            };
            aiUsed = true;
          }
        }
      } catch (e) {
        debug = e.message;
      }
    }

    return res.status(200).json({
      ...result,
      aiUsed,
      debug,
      dataSource: liveData.counts?.live > 0 ? 'live-mixed' : 'live',
      totalGamesScanned: games.length,
      liveGames: liveData.counts?.live || 0,
      updated: new Date().toISOString()
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};