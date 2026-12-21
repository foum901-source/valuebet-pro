import Link from "@/components/Link";
import { Top } from "@/components/Ui";
import PollCard from "@/components/PollCard";
import GuestNote from "@/components/GuestNote";
import CommunityHome from "@/components/social/CommunityHome";
import { isGuest } from "@/lib/guest";
import { getToday } from "@/lib/data";
import { readMine } from "@/lib/mine";
import { hotMatches, appQuestions } from "@/lib/social/themen";
import { who } from "@/lib/community";
import { hiddenFor } from "@/lib/social/core";
export const dynamic = "force-dynamic";
/** Community (V7.1/V7.2): Social Feed mit Reitern, Eingabefeld, „Darüber spricht die Sportwelt“ und Fragen der App zu echten Spielen.
 *  Alles von Nutzern erstellt; die App stellt nur gekennzeichnete Fragen zu echten Events. Keine erfundenen Beiträge, Likes oder Zahlen. */
export default async function Community({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const guest = await isGuest(), { tab } = await searchParams;
  if (guest) return <><Top refresh="off" /><div className="hero"><small>Community</small><h1>Mitreden, mittippen, messen</h1><p>Beiträge, Gruppen, Fan-Duelle und Diskussionen zu jedem Spiel gibt es für freigegebene Geräte.</p></div><GuestNote what="Feed, Gruppen, Kommentare und Abstimmungen" /></>;
  const [today, { mine }, d] = await Promise.all([getToday().catch(() => null), readMine(), who()]);
  const hidden = d ? await hiddenFor(d.id).catch(() => new Set<string>()) : new Set<string>();
  const [themen, fragen] = [today ? await hotMatches(today.matches, hidden) : [], today ? appQuestions(today.matches, mine) : []];
  return (<><Top refresh="off" />
    <header className="v-ph"><h1>Community</h1><nav className="v-qlinks" aria-label="Community-Bereiche"><Link href="/gruppen">Gruppen</Link><Link href="/aktivitaet">Aktivität</Link><Link href="/tippspiel">Ranglisten</Link><Link href="/creator">Creator</Link></nav></header>
    <div className="v-cgrid">
      <div className="v-cmain"><CommunityHome tab={tab} /></div>
      <aside className="v-cside" aria-label="Darüber spricht die Sportwelt">
        <section className="v-box"><h2 className="v-h2">Darüber spricht die Sportwelt</h2>
          {themen.length ? <ol className="v-trend">{themen.map((t) => <li key={t.fixture}><Link href={t.href}><b>{t.titel}</b><span className="mu">{t.liga}{t.live ? " · läuft" : ""} · {t.teilnehmer} {t.teilnehmer === 1 ? "Person" : "Personen"} · {t.kommentare} {t.kommentare === 1 ? "Kommentar" : "Kommentare"}</span></Link></li>)}</ol>
            : <p className="mu">Heute hat noch niemand ein Spiel kommentiert. Die Fragen unten sind ein guter Anfang.</p>}
        </section>
        {fragen.length > 0 && <section className="v-box"><h2 className="v-h2">Fragen der App</h2><p className="mu" style={{ marginTop: 0 }}>Von ValueBet zu echten Spielen deiner Sportarten. Antworten schreibst du in die Diskussion am Spiel.</p>
          {fragen.map((f) => <Link key={f.href} href={f.href} className="v-q"><span className="v-appmark">App</span><b>{f.frage}</b><span className="mu">{f.liga}</span></Link>)}</section>}
        <PollCard />
      </aside>
    </div></>);
}
