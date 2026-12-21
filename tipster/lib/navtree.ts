import { LEAGUES } from "./leagues";
import { SPORTS, type SportKey } from "./sport";
// Navigation als reine Daten (testbar). Breit: Leiste links mit allen neun Bereichen, Analysen mit ausklappbaren Unterpunkten. Schmal: fünf Ziele unten, alles Weitere im Menü.
export type NavItem = { id: string; h: string; t: string; ic: string; match: string[] };
/** match: Pfadanfänge, bei denen der Bereich als aktiv gilt (Unterseiten, ältere Adressen). */
export const AREAS: NavItem[] = [
  { id: "heute", h: "/", t: "Heute", ic: "heute", match: ["/spiel", "/demo", "/entdecken"] },
  { id: "live", h: "/live", t: "Live", ic: "live", match: [] },
  { id: "ligen", h: "/ligen", t: "Ligen", ic: "ligen", match: ["/team"] },
  { id: "news", h: "/nachrichten", t: "News", ic: "news", match: [] },
  { id: "tipps", h: "/meine-tipps", t: "Meine Tipps", ic: "tipps", match: ["/merkliste"] },
  { id: "analysen", h: "/analysen", t: "Analysen", ic: "analysen", match: ["/bilanz", "/rueckblick", "/value", "/chat", "/scheine"] },
  { id: "community", h: "/community", t: "Community", ic: "community", match: ["/tippspiel", "/gruppen", "/aktivitaet", "/u"] },
  { id: "creator", h: "/creator", t: "Creator", ic: "creator", match: [] },
  { id: "profil", h: "/profil", t: "Profil", ic: "profil", match: ["/einstellungen", "/rechtliches", "/news", "/premium", "/funktionen", "/host", "/admin", "/credits", "/betreiber"] },
];
/** Unterpunkte eines Bereichs (ausklappbar in Leiste und Menü, als Reiter auf den Seiten). guest: auch für Gäste der Vorschau. */
export type SubItem = { id: string; h: string; t: string; guest: boolean };
export const SUB: Record<string, SubItem[]> = {
  analysen: [
    { id: "spiele", h: "/analysen", t: "Spiele", guest: true },
    { id: "guete", h: "/bilanz", t: "Modellgüte", guest: true },
    { id: "rueckblick", h: "/rueckblick", t: "Wochenrückblick", guest: false },
    { id: "werte", h: "/analysen/werkzeuge", t: "Modellwerte", guest: false },
    { id: "mehr", h: "/analysen/mehr", t: "Weitere Werkzeuge", guest: true },
  ],
  community: [
    { id: "feed", h: "/community", t: "Feed", guest: true },
    { id: "gruppen", h: "/gruppen", t: "Gruppen", guest: false },
    { id: "aktivitaet", h: "/aktivitaet", t: "Aktivität", guest: false },
    { id: "ranglisten", h: "/tippspiel", t: "Ranglisten", guest: false },
  ],
};
/** Aktiver Unterpunkt zu einem Pfad. Werkzeuge unter „Weitere Werkzeuge“ (Marktquoten, Frag Tipster, Scheine) zählen dorthin. */
export function activeSub(area: string, path: string): string | undefined {
  const list = SUB[area]; if (!list) return undefined;
  const exact = list.find((s) => s.h === path) ?? [...list].sort((a, b) => b.h.length - a.h.length).find((s) => s.h !== "/analysen" && path.startsWith(s.h + "/"));
  if (area === "community" && !exact && (path.startsWith("/community/") || path.startsWith("/u/"))) return "feed";
  if (exact) return exact.id;
  return area === "analysen" && ["/value", "/chat", "/scheine"].some((m) => path === m || path.startsWith(m + "/")) ? "mehr" : undefined;
}
/** Die fünf unteren Ziele auf dem Handy. Live, Ligen und News stehen im Menü und in Heute. */
export const TAB_IDS = ["heute", "tipps", "analysen", "community", "profil"] as const;
export const TABS = TAB_IDS.map((id) => AREAS.find((a) => a.id === id)!);
const under = (p: string, h: string) => p === h || p.startsWith(h + "/");
/** Aktiver Bereich zu einem Pfad. Eigene Adresse geht vor Zuordnung, damit "/news" (Datenquellen) nicht "News" aktiviert. */
export function activeArea(path: string): string {
  const own = AREAS.find((a) => (a.h === "/" ? path === "/" : under(path, a.h)));
  return (own ?? AREAS.find((a) => a.match.some((m) => under(path, m))))?.id ?? "heute";
}
export type MoreLink = { h: string; t: string; ic: string; hostOnly?: boolean; guestOk?: boolean };
export const MORE: MoreLink[] = [
  { h: "/demo", t: "Demo-Sportabend", ic: "vier", guestOk: true }, { h: "/premium", t: "PRO AI", ic: "krone", guestOk: true }, { h: "/credits", t: "Fan Credits", ic: "krone" }, { h: "/einstellungen", t: "Einstellungen", ic: "zahnrad" },
  { h: "/news", t: "Datenquellen", ic: "info", guestOk: true }, { h: "/rechtliches", t: "Rechtliches", ic: "info", guestOk: true },
  { h: "/betreiber", t: "Betreiber-Dashboard", ic: "schloss", hostOnly: true }, { h: "/admin/moderation", t: "Moderation", ic: "schloss", hostOnly: true }, { h: "/host", t: "Host-Übersicht", ic: "schloss", hostOnly: true }, { h: "/admin", t: "Geräte freigeben", ic: "schloss", hostOnly: true },
];
const TOP = ["ger.1", "ger.2", "ger.3", "eng.1", "esp.1", "ita.1", "fra.1", "uefa.champions", "uefa.europa", "ger.dfb_pokal"];
const sportOf = (slug: string): SportKey => { const s = LEAGUES.find((l) => l.slug === slug)?.sport ?? "soccer"; return s.startsWith("hockey") ? "eishockey" : s.startsWith("basketball") ? "basketball" : s.startsWith("mma/") ? "mma" : s.startsWith("boxing") ? "boxen" : s.startsWith("tennis/") ? "tennis" : s.startsWith("esports") ? "esport" : "fussball"; };
export type LeagueGroup = { sport: SportKey; label: string; top: { slug: string; name: string; country: string }[]; rest: { slug: string; name: string; country: string }[] };
/** Wettbewerbe als klar gegliederte Gruppen je Sportart. Sportarten ohne angebundene Wettbewerbe erscheinen mit leerer Liste (sie bleiben sichtbar). */
export function leagueGroups(): LeagueGroup[] {
  const of = (sp: SportKey) => LEAGUES.filter((l) => sportOf(l.slug) === sp).map((l) => ({ slug: l.slug, name: l.name, country: l.country }));
  return SPORTS.map((s) => { const all = of(s.key), top = s.key === "fussball" ? TOP.map((t) => all.find((l) => l.slug === t)).filter((x): x is NonNullable<typeof x> => !!x) : all; return { sport: s.key, label: s.label, top, rest: all.filter((l) => !top.includes(l)) }; });
}
