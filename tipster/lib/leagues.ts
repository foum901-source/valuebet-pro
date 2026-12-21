/** Wettbewerbe (ohne Abhängigkeiten, damit auch Client-Komponenten sie importieren können). */
export type League = { slug: string; country: string; name: string; cup?: boolean; sport?: string; noModel?: boolean; source?: string };
export const LEAGUES: League[] = [
  { slug: "ger.1", country: "Deutschland", name: "Bundesliga" }, { slug: "ger.2", country: "Deutschland", name: "2. Bundesliga" },
  { slug: "esp.1", country: "Spanien", name: "La Liga" }, { slug: "esp.2", country: "Spanien", name: "La Liga 2" },
  { slug: "eng.1", country: "England", name: "Premier League" }, { slug: "eng.2", country: "England", name: "Championship" },
  { slug: "ita.1", country: "Italien", name: "Serie A" }, { slug: "ita.2", country: "Italien", name: "Serie B" },
  { slug: "fra.1", country: "Frankreich", name: "Ligue 1" }, { slug: "fra.2", country: "Frankreich", name: "Ligue 2" },
  { slug: "ned.1", country: "Niederlande", name: "Eredivisie" }, { slug: "por.1", country: "Portugal", name: "Primeira Liga" }, { slug: "tur.1", country: "Türkei", name: "Süper Lig" },
  { slug: "uefa.champions", country: "International", name: "Champions League" }, { slug: "uefa.europa", country: "International", name: "Europa League" },
  { slug: "uefa.europa.conf", country: "International", name: "Conference League" }, { slug: "usa.1", country: "USA", name: "MLS" },
  { slug: "nhl", country: "Eishockey", name: "NHL", sport: "hockey/nhl" }, { slug: "nba", country: "Basketball", name: "NBA", sport: "basketball/nba" },
  { slug: "ger.3", country: "Deutschland", name: "3. Liga", source: "OpenLigaDB" }, { slug: "ger.del", country: "Deutschland", name: "DEL", sport: "hockey/del", source: "OpenLigaDB", noModel: true }, { slug: "ger.w.1", country: "Deutschland", name: "Frauen-Bundesliga", source: "OpenLigaDB", noModel: true }, { slug: "eng.3", country: "England", name: "League One" }, { slug: "eng.fa", country: "England", name: "FA Cup", cup: true }, { slug: "eng.league_cup", country: "England", name: "League Cup", cup: true },
  { slug: "fifa.world", country: "International", name: "Weltmeisterschaft", cup: true }, { slug: "uefa.euro", country: "International", name: "Europameisterschaft", cup: true }, { slug: "uefa.nations", country: "International", name: "Nations League", cup: true }, { slug: "fifa.friendly", country: "International", name: "Länderspiele (Freundschaft)", cup: true },
  { slug: "ger.dfb_pokal", country: "Deutschland", name: "DFB-Pokal", cup: true }, { slug: "esp.copa_del_rey", country: "Spanien", name: "Copa del Rey", cup: true },
  { slug: "ita.coppa_italia", country: "Italien", name: "Coppa Italia", cup: true }, { slug: "fra.coupe_de_france", country: "Frankreich", name: "Coupe de France", cup: true },
  { slug: "sco.1", country: "Schottland", name: "Premiership" }, { slug: "bel.1", country: "Belgien", name: "Pro League" }, { slug: "aut.1", country: "Österreich", name: "Bundesliga" },
  { slug: "sui.1", country: "Schweiz", name: "Super League" }, { slug: "gre.1", country: "Griechenland", name: "Super League" }, { slug: "den.1", country: "Dänemark", name: "Superliga" },
  { slug: "swe.1", country: "Schweden", name: "Allsvenskan" }, { slug: "nor.1", country: "Norwegen", name: "Eliteserien" }, { slug: "bra.1", country: "Brasilien", name: "Serie A" },
  { slug: "arg.1", country: "Argentinien", name: "Primera División" }, { slug: "mex.1", country: "Mexiko", name: "Liga MX" }, { slug: "conmebol.libertadores", country: "International", name: "Copa Libertadores", cup: true },
];
