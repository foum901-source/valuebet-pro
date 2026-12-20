import { LEAGUES } from "./leagues";
export type NavLink = { h: string; t: string; premium?: boolean; hostOnly?: boolean };
export type NavCat = { id: string; t: string; h: string; sub: NavLink[]; hostOnly?: boolean };
const TOP = ["ger.1", "eng.1", "esp.1", "ita.1", "fra.1", "uefa.champions", "uefa.europa", "ger.2", "ger.3", "nhl", "nba"];
const NEWS = ["eng.1", "ger.1", "esp.1", "ita.1", "fra.1", "uefa.champions", "ger.2"];
const name = (slug: string) => { const l = LEAGUES.find((x) => x.slug === slug); return l ? `${l.name} · ${l.country}` : slug; };
/** Hauptkategorien der Seitenleiste (links), ausklappbar mit Unterpunkten. Reine Daten, damit sie testbar sind. */
export function navTree(): NavCat[] {
  const known = new Set(LEAGUES.map((l) => l.slug));
  return [
    { id: "heute", t: "Heute", h: "/", sub: [{ h: "/?g=zeit", t: "Nach Uhrzeit" }, { h: "/?g=liga", t: "Nach Liga" }, { h: "/?g=klar", t: "Klarstes Bild" }, { h: "/?g=unsicher", t: "Unsichere Spiele" }] },
    { id: "live", t: "Live", h: "/live", sub: [] },
    { id: "ligen", t: "Ligen und Tabellen", h: "/ligen", sub: [...TOP.filter((s) => known.has(s)).map((s) => ({ h: `/ligen/${s}`, t: name(s) })), { h: "/ligen", t: "Alle Wettbewerbe" }] },
    { id: "nachrichten", t: "Nachrichten", h: "/nachrichten", sub: [{ h: "/nachrichten?l=de", t: "Aus Deutschland" }, ...NEWS.filter((s) => known.has(s)).map((s) => ({ h: `/nachrichten?l=${s}`, t: name(s) }))] },
    { id: "tipps", t: "Meine Tipps", h: "/meine-tipps", sub: [{ h: "/scheine", t: "Meine Scheine" }, { h: "/merkliste", t: "Merkliste" }, { h: "/tippspiel", t: "Tippspiel" }] },
    { id: "analyse", t: "Analyse", h: "/bilanz", sub: [{ h: "/bilanz", t: "Modell-Bilanz" }, { h: "/rueckblick", t: "Wochenrückblick" }, { h: "/value", t: "Marktquoten", premium: true }, { h: "/chat", t: "Frag Tipster" }] },
    { id: "entdecken", t: "Entdecken", h: "/entdecken", sub: [] },
    { id: "bald", t: "Bald dabei", h: "/funktionen", sub: [{ h: "/funktionen/multiview", t: "Multiview" }, { h: "/funktionen/fight-alert", t: "Fight Alert" }, { h: "/funktionen/podcast", t: "KI-Sportpodcast" }, { h: "/funktionen/vergleich", t: "Direktvergleich" }] },
    { id: "premium", t: "Premium", h: "/premium", sub: [] },
    { id: "profil", t: "Profil und mehr", h: "/profil", sub: [{ h: "/einstellungen", t: "Einstellungen" }, { h: "/rechtliches", t: "Rechtliches" }, { h: "/news", t: "Datenquellen" }, { h: "/host", t: "Host-Übersicht", hostOnly: true }, { h: "/admin", t: "Geräte freigeben", hostOnly: true }] },
  ];
}
