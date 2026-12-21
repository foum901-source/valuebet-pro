import Link from "@/components/Link";
import { Top } from "@/components/Ui";
import { FEATURES, STATUS_LABEL } from "@/lib/features";
/** Ehrlicher Stand der Funktionen: aktiv (echte Daten), Demo (erfundene Beispieldaten), in Vorbereitung, bewusst nicht aktiviert. */
export default function Funktionen() {
  const phases = [...new Set(FEATURES.map((f) => f.phase))].sort((a, b) => a - b);
  return (<><Top refresh="off" /><div className="hero"><small>Stand der Funktionen</small><h1>Was läuft, was kommt</h1><p>Aktiv läuft mit echten Daten. Demo ist klickbar, zeigt aber nur erfundene Beispieldaten. In Vorbereitung heißt: noch nicht gebaut, hier erscheinen keine Daten.</p></div>
    {phases.map((ph) => (<section key={ph}><h2>Phase {ph}</h2><div className="v-links">{FEATURES.filter((f) => f.phase === ph).map((f) => <Link key={f.id} href={`/funktionen/${f.id}`} className="v-link"><span><b>{f.title}</b><small>{f.stand ?? f.text}</small><span className={`badge${f.status === "aktiv" ? " pk" : f.status === "demo" ? " fl" : ""}`} style={{ marginTop: 6 }}>{STATUS_LABEL[f.status]}</span></span></Link>)}</div></section>))}</>);
}
