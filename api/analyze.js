module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Nur POST erlaubt' });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY fehlt in Vercel' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const sport = body.sport || 'Sport';
    const game = body.game || 'Unbekanntes Spiel';
    const odds = body.odds || '-';
    const context = body.context || 'keine weiteren Infos';

    const prompt = `Du bist ein nüchterner Sport-Analyst für private Wett-Analysen (18+, keine Wettberatung, keine Garantie).
Sportart: ${sport}
Spiel/Event: ${game}
Quote: ${odds}
Kontext: ${context}

Gib exakt 3 kurze Sätze auf Deutsch:
1. Einschätzung: Value vorhanden (ja/nein)?
2. Empfohlener Einsatz: 0 bis 2 % der Bankroll.
3. Kurze Begründung in einem Satz.

Wenn kein klarer Vorteil: Schreibe klar "Kein Edge – liegen lassen".`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 250 }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || 'Gemini Fehler'
      });
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Keine Antwort erhalten.';
    return res.status(200).json({ analysis: text.trim() });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Serverfehler' });
  }
};