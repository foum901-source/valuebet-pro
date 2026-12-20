import Link from "next/link";
import { Top } from "@/components/Ui";
import { FEATURES } from "@/lib/features";
export default function Funktionen() {
  const phases = [...new Set(FEATURES.map((f) => f.phase))].sort((a, b) => a - b);
  return (<><Top /><div className="hero"><small>Bald dabei</small><h1>Das kommt als Nächstes</h1><p>Diese Bereiche sind vorbereitet, laufen aber noch nicht und zeigen deshalb keine Daten.</p></div>
    {phases.map((ph) => (<section key={ph}><h2>Phase {ph}</h2><div className="grid2">{FEATURES.filter((f) => f.phase === ph).map((f) => <Link key={f.id} href={`/funktionen/${f.id}`} className="card"><b>{f.title}</b><div className="mu" style={{ margin: "4px 0 8px" }}>{f.text}</div><span className={`chip ${f.status === "gesperrt" ? "" : "hoch"}`}>{f.status === "gesperrt" ? "Bewusst nicht aktiviert" : "In Vorbereitung"}</span></Link>)}</div></section>))}</>);
}
