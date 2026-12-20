import { ImageResponse } from "next/og";
import { cookies } from "next/headers";
import { COOKIE, deviceByToken, active } from "@/lib/auth";
import { getToday, timeOf } from "@/lib/data";
import { isFixtureId } from "@/lib/votes";
export const dynamic = "force-dynamic";
/** Teilen-Karte (1080x1350): Modellwahrscheinlichkeiten eines Spiels. Keine Quoten, keine Wettempfehlung. */
export async function GET(req: Request) {
  const d = await deviceByToken((await cookies()).get(COOKIE)?.value ?? "").catch(() => null);
  if (!d || !active(d)) return new Response("Kein Zugang.", { status: 401 });
  const f = new URL(req.url).searchParams.get("f");
  if (!isFixtureId(f)) return new Response("Ungültiges Spiel.", { status: 400 });
  const m = (await getToday().catch(() => null))?.matches.find((x) => x.id === f);
  if (!m?.model) return new Response("Für dieses Spiel gibt es keine Modellrechnung.", { status: 404 });
  if (m.model.kind === "basketball") return new Response("Für Basketball gibt es noch keine Teilen-Karte (Modell nicht validiert).", { status: 404 });
  const g = (k: string) => Math.round((m.model!.picks.find((p) => p.pick === k)?.prob ?? 0) * 100);
  const rows: [string, number][] = [[m.home, g("Heimsieg")], ["Remis", g("Unentschieden")], [m.away, g("Auswärtssieg")]];
  const day = new Date(m.kickoff).toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "long", timeZone: "Europe/Berlin" });
  return new ImageResponse((
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "linear-gradient(160deg,#0b121b,#16263d)", color: "#e9eef4", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 34, color: "#d4a94f", fontWeight: 700 }}>ValueBet Pro · Modellrechnung</div>
        <div style={{ display: "flex", fontSize: 30, color: "#8a9bb0", marginTop: 14 }}>{m.league} · {day}, {timeOf(m.kickoff)} Uhr</div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.1, marginTop: 50, color: "#f3f6fa" }}>{m.home} – {m.away}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {rows.map(([name, p]) => (
          <div key={name} style={{ display: "flex", flexDirection: "column", marginBottom: 34 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 40, marginBottom: 12 }}><span>{name}</span><b>{p} %</b></div>
            <div style={{ display: "flex", height: 22, borderRadius: 11, background: "#0d141d", overflow: "hidden" }}><div style={{ display: "flex", width: `${p}%`, background: "linear-gradient(90deg,#b8892b,#e8c777)" }} /></div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", fontSize: 24, color: "#8a9bb0", lineHeight: 1.4 }}>Einfaches Tormodell (Poisson) aus Tabellenwerten, geschätzt. Keine Wettberatung, keine Gewinngarantie. 18+</div>
    </div>
  ), { width: 1080, height: 1350 });
}
