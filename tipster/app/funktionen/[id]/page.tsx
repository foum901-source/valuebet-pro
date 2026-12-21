import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { Top } from "@/components/Ui";
import { featureById, STATUS_LABEL } from "@/lib/features";
export default async function Funktion({ params }: { params: Promise<{ id: string }> }) {
  const f = featureById((await params).id);
  if (!f) notFound();
  const live = f.status === "aktiv" || f.status === "demo";
  return (<><Top refresh="off" /><div className="hero"><small>{STATUS_LABEL[f.status]}</small><h1>{f.title}</h1><p>{f.text}</p></div>
    {live && <section className={`v-box${f.status === "demo" ? " an" : ""}`}><h3>{f.status === "demo" ? "Als Demo klickbar" : "Das läuft heute"}</h3><div>{f.stand}</div>{f.href && <Link href={f.href} className="btn" style={{ marginTop: 10 }}>{f.status === "demo" ? "Demo öffnen" : "Jetzt ansehen"}</Link>}</section>}
    <div className="note">{live ? <b>Das fehlt noch bis zum vollen Umfang:</b> : <><b>Noch nicht verfügbar.</b> Hier erscheinen keine Beispieldaten. Das fehlt noch:</>}<ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>{f.braucht.map((x) => <li key={x}>{x}</li>)}</ul></div>
    <Link href="/funktionen" className="more" style={{ marginTop: 12, display: "inline-block" }}>Alle Funktionen ansehen</Link></>);
}
