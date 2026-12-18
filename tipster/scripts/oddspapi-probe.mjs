// Einmaliger Probe-Lauf (verbraucht 2 Anfragen): zeigt die Struktur der Stake-Quoten, damit die Märkte korrekt zugeordnet werden.
// Aufruf: ODDSPAPI_KEY=dein_schluessel node scripts/oddspapi-probe.mjs
const key = process.env.ODDSPAPI_KEY; if (!key) { console.error("ODDSPAPI_KEY fehlt"); process.exit(1); }
const B = "https://api.oddspapi.io/v4", d = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const get = async (p, q) => { const r = await fetch(`${B}/${p}?${new URLSearchParams({ ...q, apiKey: key })}`); if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`); return r.json(); };
const fx = await get("fixtures", { tournamentId: "17", from: d(0), to: d(7) }); // 17 = Premier League
const list = Array.isArray(fx) ? fx : fx.data ?? [];
if (!list.length) { console.log("Keine Spiele im Zeitraum."); process.exit(0); }
const f = list[0]; console.log("Spiel:", f.participant1Name, "-", f.participant2Name, f.fixtureId);
const o = await get("odds", { fixtureId: f.fixtureId, bookmakers: "stake" });
const m = (o.bookmakerOdds ?? o.data?.bookmakerOdds)?.stake?.markets ?? {};
console.log("Märkte bei Stake:", Object.keys(m).length);
for (const [id, mk] of Object.entries(m).slice(0, 12)) console.log(id, JSON.stringify(mk).slice(0, 300));
