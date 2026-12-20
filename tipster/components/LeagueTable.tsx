import Link from "@/components/Link";
import { Crest } from "@/components/Crest";
import { tableRows, tableColumns } from "@/lib/table";
import type { Standing } from "@/lib/providers/espn";
/** Tabelle aus den Quellwerten (ESPN oder OpenLigaDB). Spalten, die die Quelle nicht liefert, fehlen ehrlich. Die Kopfzeile bleibt beim Scrollen stehen; auf dem Handy bleiben Platz, Verein, Spiele, Differenz und Punkte. */
export default function LeagueTable({ st, stamp, slug, logos = true }: { st: Standing[]; stamp?: React.ReactNode; slug?: string; logos?: boolean }) {
  const rows = tableRows(st), c = tableColumns(rows);
  if (!rows.length) return <div className="note"><b>NICHT VERFÜGBAR:</b> Für diesen Wettbewerb liefert die Quelle keine Tabelle (zum Beispiel bei Pokalen oder vor Saisonstart).</div>;
  const team = (r: (typeof rows)[number]) => { const inner = <><Crest name={r.team} logo={logos ? r.logo : undefined} /><span>{r.team}</span></>; return slug && r.id && /^\d{1,8}$/.test(r.id) ? <Link href={`/team/${slug}/${r.id}`} prefetch={false} className="tteam">{inner}</Link> : <span className="tteam">{inner}</span>; };
  return (<><div className="tablewrap v5"><table className="tbl"><thead><tr><th scope="col"><abbr title="Platz">#</abbr></th><th scope="col" className="tname">Team</th><th scope="col"><abbr title="Spiele">Sp</abbr></th>{c.w && <th scope="col" className="c-opt"><abbr title="Siege">S</abbr></th>}{c.d && <th scope="col" className="c-opt"><abbr title="Unentschieden">U</abbr></th>}{c.l && <th scope="col" className="c-opt"><abbr title="Niederlagen">N</abbr></th>}<th scope="col" className="c-opt">Tore</th><th scope="col"><abbr title="Tordifferenz">Diff</abbr></th>{c.pts && <th scope="col"><abbr title="Punkte">Pkt</abbr></th>}</tr></thead>
    <tbody>{rows.map((r) => <tr key={r.id ?? r.team}><td>{r.rank}</td><td className="tname">{team(r)}</td><td>{r.gp}</td>{c.w && <td className="c-opt">{r.w ?? "–"}</td>}{c.d && <td className="c-opt">{r.d ?? "–"}</td>}{c.l && <td className="c-opt">{r.l ?? "–"}</td>}<td className="c-opt">{r.gf}:{r.ga}</td><td>{r.diff > 0 ? `+${r.diff}` : r.diff}</td>{c.pts && <td><b>{r.pts ?? "–"}</b></td>}</tr>)}</tbody></table></div>{stamp}</>);
}
