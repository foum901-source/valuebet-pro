// Temporärer Probe-Endpunkt (nur zum Prüfen der Stake-Quotenstruktur, danach löschen). Verbraucht 2 OddsPapi-Anfragen. Gibt den Schlüssel nie aus.
module.exports = async (req, res) => {
  try {
    const key = process.env.ODDSPAPI_KEY;
    if (!key) return res.status(500).json({ error: 'ODDSPAPI_KEY fehlt' });
    const B = 'https://api.oddspapi.io/v4';
    const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    const get = async (p, q) => {
      const r = await fetch(`${B}/${p}?${new URLSearchParams({ ...q, apiKey: key })}`);
      const t = await r.text();
      if (!r.ok) throw new Error(`${p}: HTTP ${r.status} ${t.slice(0, 200)}`);
      return JSON.parse(t);
    };
    const t = (req.query && req.query.t) || '17'; // 17 = Premier League
    const fx = await get('fixtures', { tournamentId: t, from: day(0), to: day(7) });
    const list = Array.isArray(fx) ? fx : (fx.data || []);
    if (!list.length) return res.status(200).json({ info: 'Keine Spiele im Zeitraum', topKeys: Object.keys(fx || {}) });
    const f = list[0];
    const o = await get('odds', { fixtureId: f.fixtureId, bookmakers: 'stake' });
    const bo = o.bookmakerOdds || (o.data && o.data.bookmakerOdds) || {};
    const markets = (bo.stake && bo.stake.markets) || {};
    const ids = Object.keys(markets);
    res.status(200).json({
      fixture: { id: f.fixtureId, home: f.participant1Name, away: f.participant2Name, start: f.startTime },
      oddsTopKeys: Object.keys(o), bookmakers: Object.keys(bo), marketCount: ids.length,
      sample: ids.slice(0, 14).map(id => ({ id, data: JSON.stringify(markets[id]).slice(0, 350) }))
    });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
};
