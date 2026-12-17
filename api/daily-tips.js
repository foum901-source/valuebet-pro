function mapLeagueFallback(sport) {
  return sport || 'Top-Liga';
}

function buildDeterministicPlan(games) {
  // 15+ hochwertige Einzel-Tipps mathematisch aus Quoten & Value ableiten
  const flat = [];
  games.forEach(g => {
    (g.outcomes || []).forEach(o => {
      if (o.price >= 1.35 && o.price <= 4.50) {
        flat.push({
          league: g.league,
          sport: g.sport,
          game: g.teams,
          pick: o.name,
          odd: o.price,
          stake: o.valuePct >= 4 ? '2.5%' : (o.valuePct >= 2 ? '2.0%' : '1.5%'),
          reason: `Quote ${o.price.toFixed(2)} bei ${o.bookmaker || 'Best-Buchmacher'} liegt ${o.valuePct >= 0 ? '+' : ''}${o.valuePct}% über dem Marktdurchschnitt (${o.avg}). Faire Wahrscheinlichkeit ~${o.fairProb}%.`,
          confidence: Math.min(95, Math.max(55, Math.round(60 + o.valuePct * 4))),
          valuePct: o.valuePct
        });
      }
    });
  });

  flat.sort((a, b) => (b.valuePct - a.valuePct) || (b.confidence - a.confidence));

  let tips = flat.slice(0, 16);
  // Falls zu wenige Value-Picks, mit soliden Favoriten auffüllen
  if (tips.length < 15) {
    const extra = [];
    games.forEach(g => {
      (g.outcomes || []).forEach(o => {
        if (!tips.some(t => t.game === g.teams && t.pick === o.name) && o.price >= 1.30) {
          extra.push({
            league: g.league, sport: g.sport, game: g.teams, pick: o.name, odd: o.price,
            stake: '1.0%',
            reason: `Solider Favorit/Markt-Pick bei Quote ${o.price.toFixed(2)} (${o.bookmaker || 'Buchmacher'}).`,
            confidence: 62, valuePct: o.valuePct || 0
          });
        }
      });
    });
    tips = tips.concat(extra.slice(0, Math.max(0, 15 - tips.length)));
  }

  // 4 Kombis (2er, 3er, 4er, 5er)
  const legPool = tips.slice(0, 10);
  const mkCombo = (n, name, stake, factor) => {
    const legsSel = legPool.slice(0, n);
    const totalOdd = +(legsSel.reduce((acc, x) => acc * x.odd, 1)).toFixed(2);
    return {
      name,
      legs: legsSel.map(x => `${x.game} – ${x.pick} @ ${x.odd.toFixed(2)}`),
      totalOdd,
      stake,
      reason: `KI-Systemschein aus ${n} Value-Picks mit Einzelquoten ab ${Math.min(...legsSel.map(x=>x.odd)).toFixed(2)}.`
    };
  };

  const combos = legPool.length >= 5 ? [
    mkCombo(2, '2er-Bank-Kombi', '1.5%'),
    mkCombo(3, '3er-Value-Kombi', '1.0%'),
    mkCombo(4, '4er-Power-Kombi', '0.75%'),
    mkCombo(5, '5er-High-Yield-Kombi', '0.5%')
  ] : legPool.length >= 2 ? [
    mkCombo(2, '2er-Kombi', '1.0%')
  ] : [];

  // No-Bets: Spiele mit niedrigem Max-Value oder extrem niedriger Quote
  const noBets = games
    .filter(g => (g.maxValue || 0) < 1.2)
    .slice(0, 6)
    .map(g => ({
      game: g.teams,
      reason: `Geringer Marktineffizienz-Wert (${(g.maxValue||0).toFixed(1)}%). Enge Quoten – kein klarer Edge.`
    }));

  const avgOdd = tips.length ? (tips.reduce((a,b)=>a+b.odd,0)/tips.length) : 1.8;
  const best = tips[0];
  const summary = best
    ? `Tagesfokus: ${tips.length} Value-Picks (Ø Quote ${avgOdd.toFixed(2)}), Top-Edge bei ${best.game} (${best.pick} @ ${best.odd.toFixed(2)}, +${best.valuePct}% Value). 4 Kombi-Systemscheine & ${noBets.length} No-Bets berechnet.`
    : 'Heute liegt kein klarer Edge vor – selektiv bleiben.';

  return { tips, combos, noBets, summary };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
  const geminiKey = process.env.GEMINI_API_KEY;

  try {
    const proto = req.headers['x-forwarded-proto'] || 'https';
    const host = req.headers.host || 'www.maisonsone.com';
    const gamesRes = await fetch(`${proto}://${host}/api/games`, { signal: AbortSignal.timeout(6000) });
    const gamesData = await gamesRes.json();
    const games = gamesData.games || [];

    if (!games.length) {
      return res.status(200).json({ tips: [], combos: [], noBets: [], summary: 'Keine Spiele verfügbar.', source: 'empty' });
    }

    const fallback = buildDeterministicPlan(games);
    let result = fallback;
    let aiUsed = false;
    let debugError = null;

    if (geminiKey) {
      try {
        const compact = games.slice(0, 28).map((g, i) =>
          `${i+1}. [${g.league} / ${g.sport}] ${g.teams} | ${(g.outcomes||[]).map(o=>`${o.name}@${o.price}`).join(' / ')}`
        ).join('\n');

        const prompt = `Du bist ein professioneller Value-Betting-Analyst (18+, private Analyse, keine Wettberatung).

Spiele & Best-Quoten:
${compact}

Erstelle ein komplettes Tages-Dossier:
- Mindestens 15 Einzel-Tipps (mix aus Value-Bets mit Quote 1.35–4.50, dynamisches Stake 0.5%–3%)
- 4 Kombi-Scheine: 2er, 3er, 4er und 5er-Kombi
- 6 No-Bet-Warnungen (Spiele mit schlechter Quote/hohem Risiko)
- 1 prägnantes Tagesfazit

Antworte AUSSCHLIESSLICH als JSON:
{
  "tips":[{"league":"","sport":"","game":"","pick":"","odd":1.85,"stake":"1.5%","confidence":82,"reason":""}],
  "combos":[{"name":"2er-Kombi","legs":["..."],"totalOdd":2.9,"stake":"1%","reason":""}],
  "noBets":[{"game":"","reason":""}],
  "summary":""
}`;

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
          if (Array.isArray(parsed.tips) && parsed.tips.length >= 8) {
            // Mit Fallback auffüllen, damit immer >= 15 Tips + 4 Combos + NoBets da sind
            const mergedTips = [...parsed.tips];
            fallback.tips.forEach(ft => {
              if (mergedTips.length < 15 && !mergedTips.some(x => x.game === ft.game && x.pick === ft.pick)) {
                mergedTips.push(ft);
              }
            });
            result = {
              tips: mergedTips.slice(0, 18),
              combos: (parsed.combos && parsed.combos.length >= 2) ? parsed.combos : fallback.combos,
              noBets: (parsed.noBets && parsed.noBets.length) ? parsed.noBets : fallback.noBets,
              summary: parsed.summary || fallback.summary
            };
            aiUsed = true;
          }
        }
      } catch (e) {
        debugError = e.message;
      }
    }

    return res.status(200).json({
      ...result,
      aiUsed,
      debug: debugError,
      dataSource: gamesData.source || 'live',
      notice: gamesData.notice || '',
      totalGamesScanned: games.length,
      updated: new Date().toISOString()
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};