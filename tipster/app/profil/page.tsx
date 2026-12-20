import Link from "next/link";
import { Top } from "@/components/Ui";
import { isGuest } from "@/lib/guest";
import GuestNote from "@/components/GuestNote";
const ITEMS = [
  { h: "/einstellungen", t: "Einstellungen", d: "Darstellung, Zeitzone, Spoiler-Schutz", guest: true },
  { h: "/tippspiel", t: "Tippspiel und Rangliste", d: "Punkte, Level, Serien", guest: false },
  { h: "/rueckblick", t: "Wochenrückblick", d: "Modell und beste Tipper", guest: false },
  { h: "/rechtliches", t: "Rechtliches", d: "Impressum, Datenschutz, Hinweise", guest: true },
];
export default async function Profil() {
  const guest = await isGuest();
  return (<><Top /><div className="hero"><small>Profil</small><h1>Dein Bereich</h1></div>
    {guest && <GuestNote what="Profil, Punkte und Rangliste" />}
    <div className="grid2">{ITEMS.filter((x) => !guest || x.guest).map((x) => <Link key={x.h} href={x.h} className="card"><b>{x.t}</b><div className="mu">{x.d}</div></Link>)}</div></>);
}
