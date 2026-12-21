/** Balkenpaare erwartet gegen tatsächlich je Wahrscheinlichkeitsbereich (Modellgüte und Analysen-Einstieg). */
export default function Calib({ bs, minN = 30 }: { bs: { von: number; bis: number; n: number; erwartet: number; tatsaechlich: number; ci?: [number, number] | null }[]; minN?: number }) {
  return (<figure className="v-calib" aria-label="Erwartete und tatsächliche Trefferquote je Bereich der Vorhersage">
    {bs.map((b) => <div key={b.von} className={`r${b.n < minN ? " few" : ""}`}>
      <span className="lb">{(b.von * 100).toFixed(0)}–{(b.bis * 100).toFixed(0)} %</span>
      <span className="bars"><i className="e" style={{ width: `${b.erwartet * 100}%` }} /><i className="t" style={{ width: `${b.tatsaechlich * 100}%` }} /></span>
      <span className="v"><b>{Math.round(b.tatsaechlich * 100)} %</b><small>statt {Math.round(b.erwartet * 100)} % · {b.n}×{b.ci ? ` (${Math.round(b.ci[0] * 100)}–${Math.round(b.ci[1] * 100)} %)` : ""}</small></span></div>)}
    <figcaption className="mu"><span className="k e" />Erwartet (Prozentwert des Modells) <span className="k t" />Tatsächlich eingetreten. Rechts: eingetreten statt erwartet, dahinter die Anzahl.</figcaption>
  </figure>);
}
