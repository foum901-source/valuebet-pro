import Link from "next/link";
import { Top } from "@/components/Ui";
import { MerkList } from "@/components/Saved";
export default function MeineTipps() {
  return (<><Top /><div className="hero"><small>Nur auf diesem Gerät</small><h1>Meine Tipps</h1><p>Gemerkte Spiele, Teams und Scheine. Favoriten, Erinnerungen und abgegebene Tipps werden getrennt gespeichert.</p></div>
    <h2>Gemerkte Spiele</h2><MerkList />
    <h2>Scheine</h2><Link href="/scheine" className="card"><b>Meine Scheine</b><div className="mu">Modellquoten zusammenstellen und speichern</div></Link></>);
}
