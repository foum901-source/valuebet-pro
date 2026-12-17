// api/games.js – nutzt jetzt ausschließlich die echten ESPN-Live-Daten aus /api/live
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');

  try {
    const proto = req.headers['x-forwarded-proto'] || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'www.maisonsone.com';

    const r = await fetch(`${proto}://${host}/api/live`, { signal: AbortSignal.timeout(7000) });
    const data = await r.json();

    return res.status(200).json({
      count: data.total || 0,
      liveCount: data.counts?.live || 0,
      source: 'espn-live',
      notice: 'Echte Spiele über ESPN Live-API (kostenlos). Buchmacher-Quoten nur wenn verfügbar.',
      games: data.games || [],
      updated: data.updated || new Date().toISOString()
    });
  } catch (err) {
    return res.status(500).json({ error: err.message, games: [] });
  }
};