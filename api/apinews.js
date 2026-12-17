const FEEDS = [
  { src: 'kicker', url: 'https://www.kicker.de/rss' },
  { src: 'Sport1', url: 'https://www.sport1.de/rss' },
  { src: 'ESPN', url: 'https://www.espn.com/espn/rss/news' },
  { src: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/rss.xml' },
  { src: 'Sky Sports', url: 'https://www.skysports.com/rss/12040' }
];

const FALLBACK_NEWS = [
  { src: 'kicker', title: 'Top-Clubs rotieren vor englischer Woche – Belastungssteuerung im Fokus', text: 'Mehrere Champions-League-Teilnehmer schonen Stammkräfte. Für Wetter wichtig: Aufstellungs-Rotation senkt Favoriten-Sicherheit.', link: 'https://www.kicker.de' },
  { src: 'Sky Sports', title: 'NBA Injury Report: Mehrere Stars fraglich für Nacht-Spiele', text: 'Back-to-Back Situationen und Load Management sorgen für kurzfristige Ausfälle. Quoten reagieren verzögert.', link: 'https://www.skysports.com' },
  { src: 'ESPN', title: 'UFC Fight Night: Gewichtslimit & Late Replacement News', text: 'Kampfsport-Karten ändern sich kurzfristig – Check der offiziellen Waage vor Kombi-Einbau.', link: 'https://www.espn.com' },
  { src: 'BBC Sport', title: 'Premier League Matchday Preview: Value liegt in den Underdog-Handicaps', text: 'Buchmacher preisen Top-6 Favoriten sehr eng ein; Value entsteht häufig auf X/2 oder Over/Under.', link: 'https://www.bbc.com/sport' }
];

function clean(s) {
  return (s || '')
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&[^;]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectCategory(text) {
  const t = (text || '').toLowerCase();
  if (/verletz|injur|ausfall|sperre|suspended|questionable/.test(t)) return 'Verletzung';
  if (/transfer|wechsel|signing|deal/.test(t)) return 'Transfer';
  if (/lineup|aufstellung|startelf|starting/.test(t)) return 'Aufstellung';
  if (/odds|quote|betting|wette/.test(t)) return 'Markt';
  if (/nba|basketball/.test(t)) return 'NBA';
  if (/ufc|mma|box/.test(t)) return 'Kampfsport';
  return 'Analyse';
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=1800');
  const geminiKey = process.env.GEMINI_API_KEY;

  const items = [];
  await Promise.allSettled(FEEDS.map(async (f) => {
    try {
      const r = await fetch(f.url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ValueBetPro/2.0)' },
        signal: AbortSignal.timeout(4000)
      });
      if (!r.ok) return;
      const xml = await r.text();
      const matches = xml.match(/<item[\s\S]*?<\/item>/g) || [];
      matches.slice(0, 5).forEach(item => {
        const title = clean(item.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] || '');
        const desc = clean(item.match(/<description[^>]*>([\s\S]*?)<\/description>/)?.[1] || '');
        const link = (item.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '').trim();
        if (title) {
          items.push({
            src: f.src,
            title,
            text: desc.slice(0, 220),
            link,
            category: detectCategory(title + ' ' + desc)
          });
        }
      });
    } catch (e) { /* ignore feed */ }
  }));

  let feed = items;
  let fallbackUsed = false;
  if (feed.length < 5) {
    feed = [...feed, ...FALLBACK_NEWS];
    fallbackUsed = true;
  }

  // Deduplizieren
  const seen = new Set();
  feed = feed.filter(n => {
    const k = n.title.slice(0, 45).toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 20);

  let summary = `Aktuelle Sport-Lage: ${feed.length} Meldungen aus ${new Set(feed.map(x=>x.src)).size} Quellen geladen. Fokus auf Verletzungen, Aufstellungen und Quoten-Bewegungen.`;

  if (geminiKey && feed.length) {
    try {
      const prompt = `Du bist Sport-Redakteur für ein privates Value-Betting-Team.
Fasse die wichtigsten Lage-Meldungen (Verletzungen, Sperren, Rotationen, Kampfsport-News) in 3–4 prägnanten Bulletpoints auf Deutsch zusammen.

News:
${feed.slice(0, 10).map(n => `- [${n.src} | ${n.category}] ${n.title}: ${n.text}`).join('\n')}

Antworte NUR als JSON: { "summary": "• Punkt 1\\n• Punkt 2\\n• Punkt 3" }`;

      const gr = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 350, responseMimeType: 'application/json' }
          }),
          signal: AbortSignal.timeout(6000)
        }
      );
      const gd = await gr.json();
      const txt = gd.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      if (txt) {
        const parsed = JSON.parse(txt);
        if (parsed.summary) summary = parsed.summary;
      }
    } catch (e) { /* behalte Standard-Summary */ }
  }

  return res.status(200).json({
    summary,
    count: feed.length,
    fallbackUsed,
    raw: feed,
    updated: new Date().toISOString()
  });
};