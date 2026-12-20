import Link from "next/link";
import { Top } from "@/components/Ui";
const ITEMS = [
  { h: "/ligen", t: "Ligen und Tabellen", d: "Alle Wettbewerbe mit Spielplan und Tabelle" },
  { h: "/nachrichten", t: "Nachrichten", d: "Meldungen aus den Quellen, mit Datum" },
  { h: "/bilanz", t: "Modell-Bilanz", d: "Wie gut die Prognosen bisher waren, mit Stichprobe" },
  { h: "/premium", t: "Free und Premium", d: "Was geplant ist" },
  { h: "/funktionen", t: "Geplante Funktionen", d: "Multiview, Fight Alert, Podcast und mehr (in Vorbereitung)" },
  { h: "/news", t: "Datenquellen", d: "Woher die Zahlen kommen und was fehlt" },
];
export default function Entdecken() {
  return (<><Top /><div className="hero"><small>Entdecken</small><h1>Mehr Sport</h1><p>Wettbewerbe, Nachrichten und die Güte der Modelle.</p></div>
    <div className="grid2">{ITEMS.map((x) => <Link key={x.h} href={x.h} className="card"><b>{x.t}</b><div className="mu">{x.d}</div></Link>)}</div></>);
}
