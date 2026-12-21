import Link from "@/components/Link";
import { EditSportsButton } from "@/components/SportPicker";
import { hiddenCount, mineLabel, type Mine } from "@/lib/prefs";
/** Zeigt auf Übersichtsseiten, welche Sportauswahl gerade gilt, und bietet den Schalter "Alle Sportarten" als Link an (ändert die Auswahl nicht).
 *  hrefAll und hrefMine sind die Adressen derselben Seite mit und ohne Schalter. Ohne persönliche Auswahl steht hier nur der Weg zur Auswahl. */
export default function ScopeBar({ mine, all, hrefAll, hrefMine }: { mine: Mine; all: boolean; hrefAll: string; hrefMine: string }) {
  return (<div className="v-scope" data-scope={!mine ? "keine" : all ? "alle" : "meine"}>
    <span className="t">{!mine ? "Alle Sportarten" : all ? "Alle Sportarten" : <>Meine Sportarten: <b>{mineLabel(mine)}</b></>}</span>
    {mine && <Link href={all ? hrefMine : hrefAll} scroll={false} prefetch={false} className="pill">{all ? "Nur meine zeigen" : `Alle Sportarten anzeigen (${hiddenCount(mine)} weitere)`}</Link>}
    <EditSportsButton has={!!mine} />
  </div>);
}
