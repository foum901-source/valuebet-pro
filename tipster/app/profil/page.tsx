import Link from "next/link";
import { Top } from "@/components/Ui";
import { isGuest } from "@/lib/guest";
import GuestNote from "@/components/GuestNote";
import { cookies } from "next/headers";
import { COOKIE, deviceByToken, active } from "@/lib/auth";
const ITEMS = [
  { h: "/einstellungen", t: "Einstellungen", d: "Darstellung, Zeitzone, Spoiler-Schutz", guest: true },
  { h: "/tippspiel", t: "Tippspiel und Rangliste", d: "Punkte, Level, Serien", guest: false },
  { h: "/rueckblick", t: "Wochenrückblick", d: "Modell und beste Tipper", guest: false },
  { h: "/rechtliches", t: "Rechtliches", d: "Impressum, Datenschutz, Hinweise", guest: true },
];
export default async function Profil() {
  const guest = await isGuest();
  const me = await deviceByToken((await cookies()).get(COOKIE)?.value).catch(() => null), host = !!me && active(me) && me.is_admin;
  return (<><Top /><div className="hero"><small>Profil</small><h1>Dein Bereich</h1></div>
    {host && <Link href="/host" className="card" style={{ marginBottom: 10 }}><b>Host-Übersicht</b><div className="mu">Geräte, Analyse, Datenstand</div></Link>}
    {guest && <GuestNote what="Profil, Punkte und Rangliste" />}
    <div className="grid2">{ITEMS.filter((x) => !guest || x.guest).map((x) => <Link key={x.h} href={x.h} className="card"><b>{x.t}</b><div className="mu">{x.d}</div></Link>)}</div></>);
}
