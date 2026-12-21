import { viewAsFree } from "@/lib/viewServer";
import { logError } from "@/lib/errors";
import AnalyseNav from "@/components/AnalyseNav";
import PremiumLock from "@/components/PremiumLock";
import Link from "@/components/Link";
import { fixtures } from "@/lib/providers/oddspapi";
import { Top, Badge } from "@/components/Ui";
import { LocalTime } from "@/components/LocalTime";
export const revalidate = 3600;
export default async function Value() {
  if (await viewAsFree()) return <PremiumLock what="Marktquoten im Vergleich" />;
  let list: Awaited<ReturnType<typeof fixtures>> = [], err = "";
  try { list = await fixtures(); } catch (e) { const m = e instanceof Error ? e.message : ""; err = m.includes("KEY fehlt") ? "KEY fehlt" : "Die Marktquoten konnten gerade nicht geladen werden."; if (err !== "KEY fehlt") logError("value", e); }
  return (<>
    <Top refresh="off" /><AnalyseNav cur="mehr" />
    <div className="hero"><small>Value Scanner · Marktquoten <span className="ptag">Premium</span></small><h1>Premier League</h1></div>
    <div className="note" style={{ marginBottom: 10 }}><Badge t="LIVE" /> Marktquoten über OddsPapi. Gratis-Kontingent: 250 Abrufe im Monat, deshalb werden Quoten erst beim Öffnen eines Spiels geladen (je 3 Stunden zwischengespeichert). Weitere Ligen folgen, sobald ihre Kennungen geprüft sind.</div>
    {err && <div className="note"><Badge t="NICHT VERFÜGBAR" /> {err.includes("KEY fehlt") ? "Der OddsPapi-Schlüssel ist in diesem Vercel-Projekt noch nicht hinterlegt (Settings → Environment Variables → ODDSPAPI_KEY, danach Redeploy)." : err}</div>}
    {!err && !list.length && <div className="note">Keine Spiele in den nächsten 7 Tagen.</div>}
    {Object.entries(list.reduce<Record<string, typeof list>>((g, f) => { const k = new Date(f.start).toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "2-digit", timeZone: "Europe/Berlin" }); (g[k] ??= []).push(f); return g; }, {})).map(([day, fs]) => (<div key={day}><h3 className="lg">{day}</h3>
      {fs.map((f) => (<Link key={f.id} href={`/value/${f.id}`} className="card"><div className="row"><b>{f.home} – {f.away}</b><span className="mu"><LocalTime iso={f.start} /> ›</span></div><div className="mu" style={{ marginTop: 4 }}>Marktquoten und Value ansehen</div></Link>))}</div>))}
  </>);
}
