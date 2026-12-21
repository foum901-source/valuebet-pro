import Link from "@/components/Link";
import { Top } from "@/components/Ui";
export default function NotFound() {
  return (<><Top refresh="off" /><div className="hero"><small>Nicht gefunden</small><h1>Diese Seite gibt es nicht</h1><p>Das Spiel oder die Seite wurde nicht gefunden oder ist abgelaufen.</p></div>
    <Link href="/" className="card"><b>Zur Startseite</b><div className="mu">Heutige Spiele ansehen</div></Link></>);
}
