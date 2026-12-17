module.exports = async (req, res) => {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) return res.status(500).json({ error: 'GEMINI_API_KEY fehlt' });

  const feeds = [
    { src: 'kicker', url: 'https://www.kicker.de/rss' },
    { src: 'Sport1', url: 'https://www.sport1.de/rss' },
    { src: 'ESPN', url: 'https://www.espn.com/espn/rss/news' }
  ];

  try {
    const items = [];

    await Promise.allSettled(
      feeds.map(async (f) => {
        const r = await fetch(f.url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!r.ok) return;
        const xml = await r.text();
        const matches = xml.match(/<item[\s\S]*?<\/item>/g) || [];
        matches.slice(0, 6).forEach(item => {
          const title = item.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] || '';
          const desc = item.match(/<description[^>]*>([\s\S]*?)<\/description>/)?.[1] || '';
          const link = item.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '';
          if (title) {
            items.push({
              src: f.src,
              title: clean(title),
              text: clean(desc).slice(0, 220),
              link: link.trim()
            });
          }
        });
      })
    );

    if (items.length === 0) {
      return res.status(200).json({ raw: [], summary: 'Aktuell keine News erreichbar.' });
    }

    let summary = 'Aktuelle Sport-Lage geladen.';
    try {
      const prompt = `Fasse diese Sport-News in 3 prägnanten Sätzen auf Deutsch zusammen. Fokussiere auf Verletzungen, Sperren, Aufstellungen und Formtrends für Wett-Entscheidungen.

News:
${items.slice(0, 12).map(n => `- [${n.src}] ${n.title}: ${n.text}`).join('\n')}

Antworte NUR als JSON: { "summary": "..." }`;

      const gr = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 300, responseMimeType: 'application/json' }
          })
        }
      );
      const gd = await gr.json();
      const txt = gd.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      if (txt) {
        const parsed = JSON.parse(txt);
        if (parsed.summary) summary = parsed.summary;
      }
    } catch (e) { /* Fallback-Text behalten */ }

    return res.status(200).json({
      summary,
      raw: items.slice(0, 18),
      updated: new Date().toISOString()
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

function clean(s) {
  return s
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&[^;]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}