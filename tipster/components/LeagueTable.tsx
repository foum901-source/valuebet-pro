import { tableRows, tableColumns } from "@/lib/table";
import type { Standing } from "@/lib/providers/espn";
/** Tabelle aus den Quellwerten (ESPN oder OpenLigaDB). Spalten, die die Quelle nicht liefert, fehlen ehrlich. */
export default function LeagueTable({ st, stamp }: { st: Standing[]; stamp?: React.ReactNode }) {
  const rows = tableRows(st), c = tableColumns(rows);
  if (!rows.length) return <div className="note"><b>NICHT VERFÜGBAR:</b> Für diesen Wettbewerb liefert die Quelle keine Tabelle (zum Beispiel bei Pokalen oder vor Saisonstart).</div>;
  return (<><div className="tablewrap"><table className="tbl"><thead><tr><th>#</th><th className="tname">Team</th><th>Sp</th>{c.w && <th>S</th>}{c.d && <th>U</th>}{c.l && <th>N</th>}<th>Tore</th><th>Diff</th>{c.pts && <th>Pkt</th>}</tr></thead>
    <tbody>{rows.map((r) => <tr key={r.team}><td>{r.rank}</td><td className="tname">{r.team}</td><td>{r.gp}</td>{c.w && <td>{r.w ?? "–"}</td>}{c.d && <td>{r.d ?? "–"}</td>}{c.l && <td>{r.l ?? "–"}</td>}<td>{r.gf}:{r.ga}</td><td>{r.diff > 0 ? `+${r.diff}` : r.diff}</td>{c.pts && <td><b>{r.pts ?? "–"}</b></td>}</tr>)}</tbody></table></div>{stamp}</>);
}
