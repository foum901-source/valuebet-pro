import Link from "next/link";
import { Top } from "@/components/Ui";
import { MerkList } from "@/components/Saved";
export default function MeineTipps() {
  return (<><Top /><div className="hero"><small>Nur auf diesem Gerät</small><h1>Meine Tipps</h1><p>Gemerkte Spiele, Teams und Scheine. Favoriten, Erinnerungen und abgegebene Tipps werden getrennt gespeichert.</p></div>
    <h2>Favoriten</h2><div className="note" style={{ marginBottom: 8 }}>Gemerkte Spiele und Teams. Das ist nur eine Merkliste, kein Tipp und keine Erinnerung.</div><MerkList />
    <h2>Erinnerungen</h2><div className="note">Die Glocke an einem Spiel merkt es hier vor, ohne dass du tippen musst. Sie wird getrennt von Favoriten und Tipps gespeichert und braucht ein freigegebenes Gerät. Die Liste hier folgt in einem nächsten Schritt.</div>
    <h2>Abgegebene Tipps</h2><Link href="/tippspiel" className="card"><b>Tippspiel</b><div className="mu">Deine Tipps, Punkte und Serien</div></Link>
    <h2>Scheine</h2><Link href="/scheine" className="card"><b>Meine Scheine</b><div className="mu">Modellquoten zusammenstellen und speichern</div></Link></>);
}
