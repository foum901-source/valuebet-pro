import Link from "next/link";
import { Top } from "@/components/Ui";
import { FEATURES } from "@/lib/features";
export default function Funktionen() {
  return (<><Top /><div className="hero"><small>In Vorbereitung</small><h1>Geplante Funktionen</h1><p>Diese Bereiche sind als Platzhalter angelegt. Sie funktionieren noch nicht und zeigen keine Daten.</p></div>
    <div className="grid2">{FEATURES.map((f) => <Link key={f.id} href={`/funktionen/${f.id}`} className="card"><b>{f.title}</b><div className="mu">{f.status === "gesperrt" ? "Bewusst nicht aktiviert" : "In Vorbereitung"} · Phase {f.phase}</div></Link>)}</div></>);
}
