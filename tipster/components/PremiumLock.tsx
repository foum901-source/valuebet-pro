import Link from "@/components/Link";
import { Top } from "@/components/Ui";
/** Hinweiskarte für eine Premium-Funktion in der Free-Ansicht. Kein Bezahlfluss: Preise und Zahlungsanbieter stehen noch nicht fest. */
export default function PremiumLock({ what }: { what: string }) {
  return (<><Top /><div className="hero"><small>Premium</small><h1>{what}</h1><p>Diese Funktion gehört zu Premium. Du siehst die App gerade als Free.</p></div>
    <div className="card"><b>Was Premium hier bringt</b><div className="mu" style={{ marginTop: 6 }}>Dieselbe App, mehr Tiefe. Preis und Laufzeit stehen noch nicht fest, bezahlen kann man heute noch nichts.</div><Link href="/premium" className="btn" style={{ marginTop: 12 }}>Free und Premium ansehen</Link></div></>);
}
