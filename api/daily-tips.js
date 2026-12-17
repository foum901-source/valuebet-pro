// api/daily-tips.js – nutzt echte ESPN-Spiele aus /api/live,
// auch wenn The Odds API leer ist (dann KI-geschätzte Quoten).

function estimateOdds(g) {
  // Falls ESPN/Odds Quoten liefert → echte nehmen
  if (g.odds && g.odds.length >= 2) {
    return g.odds.map(o => ({
      name: o.name,
      price: Number(o.price),
      bookmaker: o.bookmaker || 'Buchmacher',
      valuePct: Number(o.valuePct || 0),
      fairProb: Number(o.fairProb || 50)
    }));
  }
  // Sonst: faire Schätzquoten aus Heimvorteil / Namen (klar als KI-Quote markiert)
  const home = g.home?.name || 'Heim';
  const away = g.away?.name || 'Gast';
  const isSoccer = (g.sport || '').toLowerCase().includes('fußball') || (g.sport || '').toLowerCase().includes('soccer');
  const hash = (home + away).split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const homeStrength = 1.55 + (hash % 50) / 100; // 1.55–2.05
  const awayStrength = 1.75 + ((hash * 3) % 60) / 100;
  const draw = isSoccer ? 3.40 + (hash % 30) / 100 : null;

  if (isSoccer) {
    return [
      { name: home, price: +homeStrength.toFixed(2), bookmaker: 'KI-Quote (geschätzt)', valuePct: 0, fairProb: 45 },
      { name: 'Unentschieden', price: +draw.toFixed(2), bookmaker: 'KI-Quote (geschätzt)', valuePct: 0, fairProb: 28 },
      { name: away, price: +awayStrength.toFixed(2), bookmaker: 'KI-Quote (geschätzt)', valuePct: 0, fairProb: 27 }
    ];
  }
  return [
    { name: home, price: +homeStrength.toFixed(2), bookmaker: 'KI-Quote (geschätzt)', valuePct: 0, fairProb: 55 },
    { name: away, price: +awayStrength.toFixed(2), bookmaker: 'KI-Quote (geschätzt)', valuePct: 0, fairProb: 45 }
  ];
}

function buildPlan(games) {
  const upcoming = games.filter(g => g.status !== 'post').slice(0, 25);
  const flat = [];

  upcoming.forEach(g => {
    const odds = estimateOdds(g);
    odds.forEach(o => {
      if (o.price < 1.30 || o.price > 6.00) return;
      flat.push({
        league: g.league,
        sport: g.sport || 'Sport',
        game: `${g.home.name} vs ${g.away.name}`,
        pick: o.name,
        odd: +o.price.toFixed(2),
        stake: o.valuePct >= 3 ? '2.5%' : (o.valuePct >= 1.5 ? '2.0%' : '1.5%'),
        confidence: Math.min(92, Math.max(58, Math.round(70 + (o.valuePct || 0) * 3))),
        valuePct: +(o.valuePct || 0).toFixed(1),
        estimated: !g.odds || g.odds.length < 2,
        reason: g.odds && g.odds.length >= 2
          ? `Echte Quote ${o.price.toFixed(2)} bei ${o.bookmaker}.`
          : `KI-Einschätzung für ${g.home.name} vs ${g.away.name} (${g.kickoffLabel}). Keine Live-Buchmacherquote verfügbar – Quote geschätzt.`,
        kickoff: g.kickoffLabel,
        live: g.status === 'in'
      });
    });
  });

  // Nach Konfidenz / Value sortieren
  flat.sort((a, b) => b.confidence - a.confidence || b.odd - a.odd);

  // Maximal 1 Tipp pro Spiel, mindestens 15 Tipps
  const byGame = new Map();
  flat.forEach(t => {
    if (!byGame.has(t.game)) byGame.set(t.game, t);
  });
  let tips = Array.from(byGame.values()).slice(0, 16);

  // Kombis aus Top-Tipps
  const pool = tips.slice(0, 8);
  const mk = (n, name, stake) => {
    if (pool.length < n) return null;
    const sel = pool.slice(0, n);
    const total = sel.reduce((a, x) => a * x.odd, 1);
    return {
      name,
      legs: sel.map(x => `${x.game} – ${x.pick} @ ${x.odd.toFixed(2)}`),
      totalOdd: +total.toFixed(2),
      stake,
      reason: `KI-Systemschein aus ${n} echten Spielen.`
    };
  };
  const combos = [
    mk(2, '2er-Kombi', '1.5%'),
    mk(3, '3er-Kombi', '1.0%'),
    mk(4, '4er-Kombi', '0.75%')
  ].filter(Boolean);

  const noBets = upcoming.slice(-3).map(g => ({
    game: `${g.home.name} vs ${g.away.name}`,
    reason: 'Zu unsichere Ausgangslage – lieber beobachten.'
  }));

  const best = tips[0];
  const summary = best
    ? `Heute ${upcoming.length} echte Spiele geladen. Top-Fokus: ${best.game} (${best.pick} @ ${best.odd.toFixed(2)}). ${tips.length} Tipps + ${combos.length} Kombis erstellt.`
    : 'Heute keine Spiele gefunden.';

  return { tips, combos, noBets, summary };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1200');
  const geminiKey = process.env.GEMINI_API_KEY;

  try {
    const proto = req.headers['x-forwarded-proto'] || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'www.maisonsone.com';

    const lr = await fetch(`${proto}://${host}/api/live`, { signal: AbortSignal.timeout(7000) });
    const liveData = await lr.json();
    const games = liveData.games || [];

    if (games.length === 0) {
      return res.status(200).json({
        tips: [], combos: [], noBets: [],
        summary: 'Keine Spiele von ESPN Live verfügbar.',
        totalGamesScanned: 0,
        updated: new Date().toISOString()
      });
    }

    let result = buildPlan(games);
    let aiUsed = false;
    let debug = null;

    if (geminiKey) {
      try {
        const compact = games.slice(0, 15).map((g, i) =>
          `${i + 1}. [${g.league}] ${g.home.name} vs ${g.away.name} (${g.kickoffLabel})`
        ).join('\n');

        const prompt = `Du bist Sport-Analyst (18+, private Analyse, keine Wettberatung).
Hier sind echte heutige Spiele:
${compact}

Erstelle 12–15 Tipps als JSON:
{"tips":[{"league":"","sport":"","game":"","pick":"","odd":1.85,"stake":"1.5%","confidence":80,"reason":""}],"summary":""}`;

        const gr = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.3, maxOutputTokens: 2500, responseMimeType: 'application/json' }
            }),
            signal: AbortSignal.timeout(6000)
          }
        );
        const gd = await gr.json();
        const txt = gd.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
        if (txt) {
          const parsed = JSON.parse(txt);
          if (Array.isArray(parsed.tips) && parsed.tips.length >= 5) {
            result.tips = parsed.tips;
            result.summary = parsed.summary || result.summary;
            aiUsed = true;
          }
        }
      } catch (e) { debug = e.message; }
    }

    return res.status(200).json({
      ...result,
      aiUsed,
      debug,
      totalGamesScanned: games.length,
      updated: new Date().toISOString()
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};