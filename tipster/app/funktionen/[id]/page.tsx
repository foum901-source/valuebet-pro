import Link from "next/link";
import { notFound } from "next/navigation";
import { Top } from "@/components/Ui";
import { featureById } from "@/lib/features";
export default async function Funktion({ params }: { params: Promise<{ id: string }> }) {
  const f = featureById((await params).id);
  if (!f) notFound();
  return (<><Top /><div className="hero"><small>{f.status === "gesperrt" ? "Bewusst nicht aktiviert" : "In Vorbereitung"}</small><h1>{f.title}</h1><p>{f.text}</p></div>
    <div className="note"><b>Noch nicht verfügbar.</b> Hier erscheinen keine Beispieldaten. Das fehlt noch:<ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>{f.braucht.map((x) => <li key={x}>{x}</li>)}</ul></div>
    <Link href="/funktionen" className="card" style={{ marginTop: 12 }}><b>Alle geplanten Funktionen</b></Link></>);
}
