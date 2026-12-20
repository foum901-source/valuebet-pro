import Link from "@/components/Link";
import { Top } from "@/components/Ui";
import PollCard from "@/components/PollCard";
import GuestNote from "@/components/GuestNote";
import { SIcon } from "@/components/SportIcon";
import { isGuest } from "@/lib/guest";
/** Community: was es heute wirklich gibt (Tippspiel, Rangliste, Umfrage, Kommentare am Spiel). Geplantes steht getrennt und ist kein Menüpunkt. */
export default async function Community() {
  const guest = await isGuest();
  return (<><Top />
    <div className="hero"><small>Community</small><h1>Mittippen, mitreden</h1><p>Nur Punkte, kein Geld. Tipps, Kommentare und Abstimmungen gehören zu freigegebenen Geräten.</p></div>
    {guest ? <GuestNote what="Tippspiel, Rangliste, Kommentare und Abstimmungen" /> : <PollCard />}
    <div className="v-links">
      <Link href={guest ? "/zugang" : "/tippspiel"} className="v-link"><SIcon n="tipps" /><span><b>Tippspiel und Rangliste</b><small>Ausgang tippen, Punkte und Serien sammeln, Rangliste ansehen</small></span></Link>
      <Link href="/meine-tipps" className="v-link"><SIcon n="glocke" /><span><b>Meine Tipps</b><small>Gemerkte Events, Glocken und abgegebene Tipps</small></span></Link>
      {!guest && <Link href="/rueckblick" className="v-link"><SIcon n="analysen" /><span><b>Wochenrückblick</b><small>Modell gegen Community und die besten Tipper</small></span></Link>}
      <Link href="/analysen/creator" className="v-link"><SIcon n="community" /><span><b>Creator-Thesen</b><small>Wie Thesen geprüft werden, an Demo-Beispielen</small></span></Link>
    </div>
    <h2>Am Spiel</h2><div className="note">Kommentare, Reaktionen und die Abstimmung „Community gegen Modell“ findest du in jedem Match Center unter dem Reiter Community.</div>
    <h2>Geplant, noch nicht gebaut</h2><div className="note">Private Live-Räume für Freunde, Freundesligen und das Creator-Programm. Sie erscheinen hier, sobald sie benutzbar sind. Den Stand zeigt <Link href="/funktionen" style={{ fontWeight: 600 }}>Was kommt</Link>.</div></>);
}
