import Link from "@/components/Link";
import { cookies } from "next/headers";
import { Top } from "@/components/Ui";
import Credits from "@/components/Credits";
import GuestNote from "@/components/GuestNote";
import { MySportsLink } from "@/components/SportPicker";
import ThemeToggle from "@/components/Theme";
import { SIcon, type IconName } from "@/components/SportIcon";
import { COOKIE, active, deviceByToken } from "@/lib/auth";
import { isGuest } from "@/lib/guest";
type Item = { h: string; t: string; d: string; ic: IconName; guest?: boolean };
const MINE: Item[] = [
  { h: "/meine-tipps", t: "Meine Tipps", d: "Stern, Glocke und Tipps dieses Geräts", ic: "tipps", guest: true },
  { h: "/tippspiel", t: "Tippspiel und Rangliste", d: "Punkte, Level und Serien", ic: "community" },
  { h: "/rueckblick", t: "Wochenrückblick", d: "Modell und beste Tipper der Woche", ic: "analysen" },
];
const APP: Item[] = [
  { h: "/einstellungen", t: "Einstellungen", d: "Erinnerungen, Darstellung, Spoiler-Schutz", ic: "zahnrad" },
  { h: "/premium", t: "Free und Premium", d: "Was heute frei ist und was später Premium wird", ic: "krone", guest: true },
  { h: "/demo", t: "Demo-Sportabend", d: "Alle sieben Sportarten mit Beispieldaten", ic: "vier", guest: true },
  { h: "/news", t: "Datenquellen", d: "Woher Spielstände, Tabellen und Meldungen kommen", ic: "info", guest: true },
  { h: "/rechtliches", t: "Rechtliches", d: "Impressum, Datenschutz, Hinweise", ic: "info", guest: true },
];
const HOST: Item[] = [{ h: "/host", t: "Host-Übersicht", d: "Geräte, Analyse, Datenstand", ic: "schloss" }, { h: "/admin", t: "Geräte freigeben", d: "Anfragen annehmen, sperren, verlängern", ic: "schloss" }];
const List = ({ items, lead }: { items: Item[]; lead?: React.ReactNode }) => <div className="v-links">{lead}{items.map((x) => <Link key={x.h} href={x.h} className="v-link"><SIcon n={x.ic} /><span><b>{x.t}</b><small>{x.d}</small></span><span className="go"><SIcon n="chev" size={18} /></span></Link>)}</div>;
/** Profil: alles Persönliche und alles rund um die App an einem Ort, auch Punkte und Shop. Gäste der Vorschau sehen nur, was ohne Freigabe funktioniert. */
export default async function Profil() {
  const guest = await isGuest(), me = await deviceByToken((await cookies()).get(COOKIE)?.value).catch(() => null), ok = active(me), host = ok && !!me?.is_admin;
  return (<>
    <Top refresh="off" />
    <div className="hero"><small>{ok && me ? `Gerät: ${me.name}` : "Gastvorschau"}</small><h1>Profil</h1></div>
    <h2>Dein Bereich</h2>
    <List lead={<MySportsLink />} items={MINE.filter((x) => !guest || x.guest)} />
    {guest && <GuestNote what="Tippspiel, Rangliste und Punkte" />}
    <h2>Punkte und Shop</h2>
    {guest ? <div className="note">Punkte sammelst du mit dem Tippspiel auf einem freigegebenen Gerät. Sie haben keinen Geldwert.</div> : <><Credits /><div className="note" style={{ marginTop: 8 }}>Der Shop ist noch geschlossen: Einlösen ist auf dem Server gesperrt, es wird nichts abgebucht. Punkte haben keinen Geldwert und lassen sich nicht kaufen.</div></>}
    <h2>App</h2>
    <List items={APP.filter((x) => !guest || x.guest)} />
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "12px 0" }}><span className="mu">Design</span><ThemeToggle /></div>
    {host && <><h2>Host</h2><List items={HOST} /></>}
  </>);
}
