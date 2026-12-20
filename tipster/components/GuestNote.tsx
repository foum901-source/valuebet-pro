import Link from "@/components/Link";
/** Ersetzt alle Bausteine mit Konto-Funktionen in der Gastansicht. */
export default function GuestNote({ what = "Tippen, Kommentare, Abstimmungen und Erinnerungen" }: { what?: string }) {
  return <div className="note" style={{ margin: "12px 0" }}>{what} gibt es mit freigegebenem Gerät. <Link href="/zugang">Zugang anfragen</Link></div>;
}
