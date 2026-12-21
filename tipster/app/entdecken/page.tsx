import Link from "@/components/Link";
import { Top } from "@/components/Ui";
import { Icon, type IconName } from "@/components/Icon";
const ITEMS: { h: string; t: string; d: string; ic: IconName }[] = [
  { h: "/ligen", t: "Ligen und Tabellen", d: "Alle Wettbewerbe mit Spielplan und Tabelle", ic: "ligen" },
  { h: "/nachrichten", t: "Nachrichten", d: "Bild, Überschrift und Kurztext mit Quelle", ic: "nachrichten" },
  { h: "/bilanz", t: "Modell-Bilanz", d: "Wie gut die Prognosen waren, mit Stichprobe", ic: "analyse" },
  { h: "/tippspiel", t: "Tippspiel", d: "Punkte, Level, Serien und Rangliste", ic: "tipps" },
  { h: "/funktionen", t: "Was als Nächstes kommt", d: "Funktionen in Arbeit, mit Stand", ic: "bald" },
  { h: "/news", t: "Datenquellen", d: "Woher die Zahlen kommen", ic: "entdecken" },
];
export default function Entdecken() {
  return (<><Top />
    <div className="hero big"><small>Entdecken</small><h1>Mehr Sport.<br />Mehr Durchblick.</h1><p>Wettbewerbe, Nachrichten und eine Bilanz, die du nachprüfen kannst.</p></div>
    <Link href="/premium" className="promo"><span className="chip">Premium</span><b>Dieselbe App, mehr Tiefe.</b><span>Marktquoten im Vergleich, ausführliche Analyse und tiefe Statistik pro Spiel.</span><small>Preis und Start stehen noch nicht fest. Heute kann man noch nichts buchen.</small><span className="btn">Free und Premium ansehen</span></Link>
    <div className="tiles big">{ITEMS.map((x) => <Link key={x.h} href={x.h} className="tile"><span className="ic"><Icon n={x.ic} /></span><b>{x.t}</b><small>{x.d}</small></Link>)}</div></>);
}
