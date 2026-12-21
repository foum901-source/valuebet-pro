import Link from "@/components/Link";
import { Top } from "@/components/Ui";
import { FREE_FEATURES, PRO_FEATURES, PRO_AI } from "@/lib/economy-config";
/** PRO AI (V7.3): Alles Grundlegende bleibt kostenlos. Premium ist nur die fortgeschrittene KI-Analyse. Preise sind Planung, keine Zahlung aktiv. */
export default function Premium() {
  const eur = (n: number) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
  return <><Top refresh="off" />
    <section className="v-pro">
      <small>PRO AI</small><h1>Die Analyse hinter dem Spiel</h1>
      <p>ValueBet bleibt kostenlos: Live-Ergebnisse, alle Sportarten, Community, Gruppen und Tippspiel. PRO AI ergänzt tiefe, nachvollziehbare KI-Analysen. Ziel: Jede Aussage soll sich auf echte, nachvollziehbare Daten stützen, ohne erfundene Wahrscheinlichkeiten und ohne Erfolgsversprechen. PRO AI ist noch in Vorbereitung.</p>
      <p className="v-small"><b>Geplant, noch nicht buchbar</b></p>
      <div className="v-price" aria-label="Geplante Preise, noch nicht buchbar"><div><b className="v-num">{eur(PRO_AI.monthlyEur)}</b><span>im Monat</span></div><div><b className="v-num">{eur(PRO_AI.yearlyEur)}</b><span>im Jahr</span></div></div>
      <p className="mu">Vorläufige Testpreise. {PRO_AI.PAYMENTS_ENABLED ? "" : "Bezahlen ist noch nicht möglich, und auch mit Fan Credits lässt sich PRO AI noch nicht freischalten."}</p>
      <Link href="/credits" className="btn ghost">Fan Credits ansehen</Link>
    </section>
    <h2 className="v-h2">Geplant für PRO AI (noch nicht verfügbar)</h2>
    <div className="v-profeat">{PRO_FEATURES.map((f) => <div key={f.t}><b>{f.t}</b><small className="mu">{f.b}</small></div>)}</div>
    <h2 className="v-h2">Bleibt immer kostenlos</h2>
    <ul className="v-free">{FREE_FEATURES.map((f) => <li key={f}>{f}</li>)}</ul>
    <p className="mu">Premium verleiht keine Rechte in Gruppen oder der Moderation. Kostenlose Funktionen werden nicht verschlechtert, es gibt keine Werbe-Pop-ups für PRO AI.</p>
  </>;
}
