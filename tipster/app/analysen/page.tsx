import Link from "@/components/Link";
import { cookies } from "next/headers";
import { Top } from "@/components/Ui";
import AnalyseNav from "@/components/AnalyseNav";
import AnalyseView from "@/components/AnalyseView";
import { Crest } from "@/components/Crest";
import { SIcon } from "@/components/SportIcon";
import { MODELL_HINWEIS, analyse } from "@/lib/analyse";
import { getLocalDay, type Match } from "@/lib/data";
import { one } from "@/lib/days";
import { sourceOf, sportOfSlug } from "@/lib/ev";
import { isGuest } from "@/lib/guest";
import { readMine } from "@/lib/mine";
import { allOn, inMine } from "@/lib/prefs";
import ScopeBar from "@/components/ScopeBar";
import Upcoming from "@/components/Upcoming";
import { isTopspiel, maxProb } from "@/lib/klarheit";
import { matchHref } from "@/lib/matchLink";
import { logosOn } from "@/lib/media";
import { TZ_COOKIE, shiftYmd, validTz, whenIn, ymdIn } from "@/lib/tz";
/** Analysen: oben die Analyse des gewählten Spiels (Kernaussage, drei belegte Einflussfaktoren, Gegenargument, Datenstand, Unsicherheit), daneben weitere analysierbare Spiele. Die Modellgüte hat einen eigenen Reiter. */
export default async function Analysen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams, guest = await isGuest(), tz = validTz((await cookies()).get(TZ_COOKIE)?.value), now = new Date(), today = ymdIn(now, tz), logos = logosOn(guest);
  const days = await Promise.all([getLocalDay(today, tz), getLocalDay(shiftYmd(today, 1), tz)]);
  const pre = days.flatMap((d) => d.matches).filter((m) => m.state === "pre" && Date.parse(m.kickoff) > now.getTime() - 5 * 60000), every = pre.filter((m) => m.model), want = one(sp.e);
  // Persönliche Sportauswahl (V6.2 strikt): Analysen nur aus den eigenen Sportarten, auch wenn dort gerade nichts ansteht. Eine andere Sportart erscheint nur mit dem Schalter
  // „Alle Sportarten anzeigen“ oder über einen Direktlink auf ein Spiel.
  const { mine } = await readMine(), all = allOn(mine, one(sp.alle) === "1"), ready = all ? every : every.filter((m) => inMine(sportOfSlug(m.slug), mine));
  const asked: Match | undefined = want ? pre.find((m) => m.id === want) : undefined;
  const q = (id: string) => `/analysen?e=${encodeURIComponent(id)}${mine && all ? "&alle=1" : ""}`;
  const focus = (asked?.model ? asked : undefined) ?? ready.find((m) => isTopspiel(m)) ?? [...ready].sort((a, b) => (maxProb(b.model) ?? 0) - (maxProb(a.model) ?? 0))[0];
  const row = (m: Match) => (<Link key={m.id} href={q(m.id)} prefetch={false} scroll className="v-newsrow" aria-current={focus?.id === m.id ? "true" : undefined} style={focus?.id === m.id ? { background: "var(--fl)" } : undefined}>
    <span style={{ minWidth: 0 }}><small>{whenIn(m.kickoff, tz, now)} · {m.league}</small><b>{m.home} – {m.away}</b><small style={{ display: "block" }}>{analyse(m, sourceOf(m.slug)).kern}</small></span></Link>);
  return (<><Top /><AnalyseNav cur="spiele" />
    <div className="hero"><small>Analysen</small><h1>{focus ? "Was sagen die Zahlen?" : "Heute nichts zu rechnen"}</h1></div>
    <ScopeBar mine={mine} all={all} hrefAll="/analysen?alle=1" hrefMine="/analysen" />
    <div className="v-grid two">
      <div>
        {asked && !asked.model && <div className="v-box"><h3>{asked.home} – {asked.away}: keine Analyse möglich</h3>Für dieses Spiel fehlen die Tabellenwerte beider Mannschaften (zum Beispiel Pokal oder Länderspiel). Ohne sie rechnet das Modell nicht, und es wird nichts geschätzt.{focus && <> Analysierbar ist stattdessen das Spiel unten.</>}</div>}
        {focus ? <>
          <Link href={`${matchHref(focus)}&tab=analyse`} prefetch={false} className="v-link" style={{ marginBottom: 12 }} data-sport={sportOfSlug(focus.slug)}><Crest name={focus.home} logo={logos ? focus.homeLogo : undefined} size="md" /><span><b>{focus.home} – {focus.away}</b><small>{focus.league} · {whenIn(focus.kickoff, tz, now)} Uhr</small></span><Crest name={focus.away} logo={logos ? focus.awayLogo : undefined} size="md" /></Link>
          <AnalyseView id={focus.id} a={analyse(focus, sourceOf(focus.slug))} stand={`Tabelle von ${sourceOf(focus.slug)}, aus dem Zwischenspeicher, stündlich erneuert`} compareHref={sportOfSlug(focus.slug) === "fussball" ? `${matchHref(focus)}&tab=statistik` : undefined} />
          <div className="v-links"><Link href="/bilanz" className="v-link"><SIcon n="check" /><span><b>Modellgüte</b><small>Die bisherige Bilanz des Modells, mit Treffern und Fehlprognosen</small></span></Link></div>
        </> : mine && !all ? <div className="v-empty"><b>In deinen Sportarten gibt es heute und morgen kein Spiel mit Modellrechnung</b>Das Modell braucht Tabellenwerte beider Mannschaften. Andere Sportarten zeigen wir nur, wenn du es willst.
          <Upcoming sports={mine} tz={tz} fromMs={now.getTime()} /><Link className="btn ghost" href="/analysen?alle=1">Alle Sportarten anzeigen</Link></div>
        : <div className="v-empty"><b>Für heute und morgen gibt es kein Spiel mit Modellrechnung</b>Das Modell braucht Tabellenwerte beider Mannschaften. {pre.length ? `Von ${pre.length} anstehenden Spielen hat keines diese Werte.` : "In den Daten steht gerade kein anstehendes Spiel."}</div>}
      </div>
      <div>
        {ready.length > 0 && <section className="v-blk" aria-label="Weitere analysierbare Spiele"><div className="v-blk-h">Analysierbare Spiele<span className="n">{ready.length}</span></div><div className="v-newsrow" style={{ minHeight: 0 }}><small>{MODELL_HINWEIS} Die Kurzsätze kommen aus der Modellrechnung und sind keine Empfehlung.</small></div>{ready.slice(0, 24).map(row)}{ready.length > 24 && <div className="v-newsrow"><small>Weitere {ready.length - 24} Spiele findest du über den Sporttag. Jede Spielseite hat den Reiter Analyse.</small></div>}</section>}
        <div className="v-links" style={{ gridTemplateColumns: "minmax(0,1fr)" }}>
          {(!mine || all || mine.some((k) => ["mma", "boxen", "tennis", "esport"].includes(k))) && <Link href="/demo?s=mma" className="v-link"><SIcon n="mma" /><span><b>Kämpfe, Tennis und E-Sport</b><small>Noch ohne angebundene Daten und ohne geprüftes Modell. Der Demo-Sportabend zeigt Vergleich, Analyse und Creator-Thesen mit erfundenen Paarungen.</small></span></Link>}
          {!guest && <Link href="/value" className="v-link"><SIcon n="krone" /><span><b>Marktquoten und Value <span className="ptag">Premium</span></b><small>Getrennte Vertiefung: Marktquote neben fairer Modellquote. Keine Empfehlung.</small></span></Link>}
        </div>
      </div>
    </div></>);
}
