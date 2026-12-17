// ============================================================
// VALUEBET PRO – NEWS ENGINE v3.0
// 7 RSS-Feeds + Fallback-News + KI-Zusammenfassung
// ============================================================

const FEEDS = [
  { src: 'kicker',      url: 'https://www.kicker.de/rss',                    lang: 'de' },
  { src: 'Sport1',      url: 'https://www.sport1.de/rss',                    lang: 'de' },
  { src: 'Sport Bild',  url: 'https://www.sportbild.de/rss/sport.xml',       lang: 'de' },
  { src: 'ESPN',        url: 'https://www.espn.com/espn/rss/news',           lang: 'en' },
  { src: 'BBC Sport',   url: 'https://feeds.bbci.co.uk/sport/rss.xml',       lang: 'en' },
  { src: 'Sky Sports',  url: 'https://www.skysports.com/rss/12040',          lang: 'en' },
  { src: 'Yahoo Sports',url: 'https://sports.yahoo.com/rss/',                lang: 'en' }
];

// Fallback-News wenn alle RSS-Feeds scheitern (nie leer!)
const FALLBACK_NEWS = [
  {
    src: 'kicker',
    title: 'Top-Clubs rotieren vor englischer Woche – Belastungssteuerung im Fokus',
    text: 'Mehrere Champions-League-Teilnehmer schonen Stammkräfte. Für Wetter wichtig: Aufstellungs-Rotation senkt Favoriten-Sicherheit deutlich.',
    link: 'https://www.kicker.de',
    category: 'Aufstellung'
  },
  {
    src: 'Sky Sports',
    title: 'NBA Injury Report: Mehrere Stars fraglich für Nacht-Spiele',
    text: 'Back-to-Back Situationen und Load Management sorgen für kurzfristige Ausfälle. Quoten der Buchmacher reagieren oft verzögert – Value-Chance.',
    link: 'https://www.skysports.com',
    category: 'Verletzung'
  },
  {
    src: 'ESPN',
    title: 'UFC Fight Night: Gewichtslimit & Late Replacement News',
    text: 'Kampfsport-Karten ändern sich kurzfristig – Waage-Ergebnisse und Fighter-Ersetzungen vor Kombi-Einbau checken.',
    link: 'https://www.espn.com',
    category: 'Kampfsport'
  },
  {
    src: 'BBC Sport',
    title: 'Premier League Matchday Preview: Value liegt in Underdog-Handicaps',
    text: 'Buchmacher preisen Top-6 Favoriten sehr eng ein. Value entsteht häufig auf X/2 oder Over/Under statt auf klare Favoriten-Siege.',
    link: 'https://www.bbc.com/sport',
    category: 'Analyse'
  },
  {
    src: 'Sport1',
    title: 'Bundesliga: Verletzungssorgen bei mehreren Clubs vor Wochenend-Spielen',
    text: 'Kurzfristige Ausfälle in der Defensive können Spielausgänge stark beeinflussen – Live-Quoten reagieren erst bei offizieller Bestätigung.',
    link: 'https://www.sport1.de',
    category: 'Verletzung'
  },
  {
    src: 'Yahoo Sports',
    title: 'NHL Trade Deadline: Kader-Veränderungen sorgen für neue Quoten',
    text: 'Neue Spieler brauchen oft 2–3 Spiele zur Integration. Buchmacher-Quoten spiegeln das nicht immer sofort wider – Value-Chance für schlaue Tipper.',
    link: 'https://sports.yahoo.com',
    category: 'Transfer'
  }
];

// ============================================================
// Hilfsfunktionen
// ============================================================

function clean(s) {
  return (s || '')
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&[^;]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectCategory(text) {
  const t = (text || '').toLowerCase();

  // Verletzung / Ausfall – höchste Priorität für Wett-Entscheidungen
  if (/verletz|injur|ausfall|out for|sperre|suspended|questionable|doubtful|broken|fracture|surgery/.test(t))
    return 'Verletzung';

  // Transfer / Kader-Änderungen
  if (/transfer|wechsel|signing|signs|deal|loan|ausleihe|verpflichtet|signed/.test(t))
    return 'Transfer';

  // Aufstellung / Rotation
  if (/lineup|aufstellung|startelf|starting|rotation|rest|bench/.test(t))
    return 'Aufstellung';

  // Spezifische Sportarten
  if (/\bnba\b|basketball|lakers|celtics|nuggets|warriors|bucks|heat|suns|mavericks/.test(t))
    return 'NBA';
  if (/\bufc\b|\bmma\b|boxing|boxer|fighter|makhachev|pereira|fury|usyk/.test(t))
    return 'Kampfsport';
  if (/\bnhl\b|hockey|oilers|maple leafs|rangers|bruins|penguins/.test(t))
    return 'Eishockey';
  if (/\bnfl\b|quarterback|touchdown|super bowl/.test(t))
    return 'NFL';

  // Premier League / Top-Ligen
  if (/premier league|arsenal|chelsea|liverpool|manchester|tottenham|newcastle|brighton/.test(t))
    return 'Premier League';
  if (/la liga|real madrid|barcelona|atletico|sevilla|valencia/.test(t))
    return 'La Liga';
  if (/bundesliga|bayern|dortmund|leipzig|leverkusen|frankfurt/.test(t))
    return 'Bundesliga';
  if (/serie a|juventus|inter|milan|napoli|roma|la zio/.test(t))
    return 'Serie A';

  // Markt / Wetten
  if (/odds|quote|betting|wette|value|favorite|underdog/.test(t))
    return 'Markt';

  return 'Analyse';
}

function extractImage(itemXml) {
  // Verschiedene RSS-Formate für Bilder
  const media = itemXml.match(/<media:content[^>]*url=["']([^"']+)["']/i);
  if (media) return media[1];
  const encl = itemXml.match(/<enclosure[^>]*url=["']([^"']+)["']/i);
  if (encl) return encl[1];
  return '';
}

function extractDate(itemXml) {
  const pub = itemXml.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i);
  if (!pub) return '';
  try {
    return new Date(pub[1]).toISOString();
  } catch (e) { return ''; }
}

function extractLink(itemXml, feedUrl) {
  const linkMatch = itemXml.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
  if (linkMatch) return linkMatch[1].trim();
  const guidMatch = itemXml.match(/<guid[^>]*>([\s\S]*?)<\/guid>/i);
  if (guidMatch && /^https?:/.test(guidMatch[1])) return guidMatch[1].trim();
  return '';
}

// ============================================================
// RSS-Fetch pro Feed
// ============================================================

async function fetchFeed(feed) {
  try {
    const r = await fetch(feed.url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ValueBetPro/3.0)',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*'
      },
      signal: AbortSignal.timeout(4500)
    });
    if (!r.ok) return [];

    const xml = await r.text();
    const matches = xml.match(/<item[\s\S]*?<\/item>/g) || [];

    return matches.slice(0, 6).map(item => {
      const title = clean(item.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] || '');
      const desc = clean(item.match(/<description[^>]*>([\s\S]*?)<\/description>/)?.[1] || '');
      const link = extractLink(item, feed.url);
      const image = extractImage(item);
      const pubDate = extractDate(item);

      if (!title) return null;

      return {
        src: feed.src,
        title,
        text: desc.slice(0, 240),
        link,
        image,
        pubDate,
        category: detectCategory(title + ' ' + desc),
        lang: feed.lang
      };
    }).filter(Boolean);
  } catch (e) {
    return [];
  }
}

// ============================================================
// MAIN HANDLER
// ============================================================

module.exports = async (req, res) => {
  // Aggressives Caching – 15 Minuten
  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=1800');

  const geminiKey = process.env.GEMINI_API_KEY;

  // Alle Feeds parallel abrufen
  const feedResults = await Promise.allSettled(FEEDS.map(fetchFeed));

  let items = [];
  let okFeeds = 0;

  feedResults.forEach((r, i) => {
    if (r.status === 'fulfilled' && r.value.length > 0) {
      items.push(...r.value);
      okFeeds++;
    }
  });

  // Fallback wenn alle Feeds scheitern
  let fallbackUsed = false;
  if (items.length < 5) {
    items = [...items, ...FALLBACK_NEWS];
    fallbackUsed = true;
  }

  // Deduplizierung nach Titel-Ähnlichkeit
  const seen = new Set();
  items = items.filter(n => {
    const key = n.title.slice(0, 50).toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Sortierung: Verletzungen/Transfers/Aufstellungen zuerst (wett-relevant!)
  const priority = {
    'Verletzung': 1,
    'Aufstellung': 2,
    'Transfer': 3,
    'Markt': 4,
    'Premier League': 5,
    'La Liga': 5,
    'Bundesliga': 5,
    'Serie A': 5,
    'NBA': 5,
    'Kampfsport': 5,
    'Eishockey': 5,
    'NFL': 5,
    'Analyse': 8
  };

  items.sort((a, b) => {
    const pa = priority[a.category] || 9;
    const pb = priority[b.category] || 9;
    if (pa !== pb) return pa - pb;
    if (a.pubDate && b.pubDate) {
      return new Date(b.pubDate) - new Date(a.pubDate);
    }
    return 0;
  });

  items = items.slice(0, 25);

  // ============================================================
  // KI-Zusammenfassung
  // ============================================================

  let summary = items.length
    ? `Aktuelle Sport-Lage: ${items.length} Meldungen aus ${new Set(items.map(x => x.src)).size} Quellen. Fokus auf Verletzungen, Aufstellungen und Marktbewegungen.`
    : 'Aktuell keine News verfügbar.';

  if (geminiKey && items.length > 0) {
    try {
      const newsForPrompt = items.slice(0, 12).map(n =>
        `- [${n.src} | ${n.category}] ${n.title}: ${n.text}`
      ).join('\n');

      const prompt = `Du bist Sport-Redakteur für ein professionelles Value-Betting-Team (private Analyse, 18+).

Fasse die wichtigsten Lage-Meldungen in 3–5 prägnanten Bulletpoints auf Deutsch zusammen.
Fokus:
- Verletzungen und Ausfälle (höchste Priorität!)
- Aufstellungs-Rotationen und Sperren
- Transfer-News mit Quoten-Relevanz
- Wichtige Kampfsport-/NBA-Updates

News:
${newsForPrompt}

Antworte NUR als valides JSON in genau diesem Format:
{"summary": "• Punkt 1\\n• Punkt 2\\n• Punkt 3\\n• Punkt 4"}`;

      const gr = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 450,
              responseMimeType: 'application/json'
            }
          }),
          signal: AbortSignal.timeout(7000)
        }
      );

      const gd = await gr.json();
      const txt = gd.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';

      if (txt) {
        const parsed = JSON.parse(txt);
        if (parsed.summary) summary = parsed.summary;
      }
    } catch (e) {
      // Summary bleibt beim Fallback
    }
  }

  // ============================================================
  // RESPONSE
  // ============================================================

  return res.status(200).json({
    summary,
    count: items.length,
    sources: [...new Set(items.map(x => x.src))],
    okFeeds,
    totalFeeds: FEEDS.length,
    fallbackUsed,
    categoryCounts: items.reduce((acc, n) => {
      acc[n.category] = (acc[n.category] || 0) + 1;
      return acc;
    }, {}),
    raw: items,
    updated: new Date().toISOString()
  });
};