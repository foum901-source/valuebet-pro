import { IS_DEMO, newsSources } from "@/lib/data";
import { Top } from "@/components/Ui";
export default function News() {
  return (
    <>
      <Top demo={IS_DEMO} />
      <h2 style={{ marginTop: 0 }}>News &amp; Quellen</h2>
      <div className="note" style={{ marginBottom: 12 }}>Hier erscheinen später echte Meldungen mit Quellenangabe. Aktuell gibt es noch keine Inhalte, damit nichts Erfundenes angezeigt wird.</div>
      {newsSources.map((s) => (<div className="card row" key={s.name}><div><b>{s.name}</b><div className="mu">{s.kind}</div></div><span className="chip">{s.status}</span></div>))}
    </>
  );
}
