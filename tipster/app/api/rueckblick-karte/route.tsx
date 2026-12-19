import { ImageResponse } from "next/og";
import { who } from "@/lib/community";
import { dbReady } from "@/lib/db";
import { loadWeek } from "@/lib/rueckblickdata";
export const dynamic = "force-dynamic";
const pc = (x: number | null) => (x === null ? "–" : `${Math.round(x * 100)} %`);
const de = (s: string) => new Date(s + "T12:00:00Z").toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
/** Wochenrückblick als Bild (1080x1350). Nur Modell-Auswertung, keine Quoten, keine Wettempfehlung. */
export async function GET() {
  if (!(await who())) return new Response("Kein Zugang.", { status: 401 });
  if (!dbReady()) return new Response("Datenbank nicht verbunden.", { status: 503 });
  const w = await loadWeek().catch(() => null);
  if (!w || w.n === 0) return new Response("Noch keine ausgewerteten Vorhersagen in dieser Woche.", { status: 404 });
  return new ImageResponse((
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "linear-gradient(160deg,#0b121b,#16263d)", color: "#e9eef4", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 34, color: "#d4a94f", fontWeight: 700 }}>ValueBet Pro · Wochenrückblick</div>
        <div style={{ display: "flex", fontSize: 30, color: "#8a9bb0", marginTop: 14 }}>{de(w.from)} bis {de(w.to)}</div>
        <div style={{ display: "flex", fontSize: 150, fontWeight: 800, marginTop: 70, color: "#f3f6fa" }}>{w.topHits} von {w.topGames}</div>
        <div style={{ display: "flex", fontSize: 40, color: "#8a9bb0" }}>wahrscheinlichste Auswahl stimmte</div>
        <div style={{ display: "flex", fontSize: 40, marginTop: 40 }}>Erwartet {pc(w.erwartet)} · Tatsächlich {pc(w.tatsaechlich)}</div>
      </div>
      {w.surprise ? <div style={{ display: "flex", flexDirection: "column", padding: 36, borderRadius: 24, background: "#0d141d", border: "2px solid #2c3b50" }}>
        <div style={{ display: "flex", fontSize: 28, color: "#d4a94f" }}>Überraschung der Woche</div>
        <div style={{ display: "flex", fontSize: 46, fontWeight: 800, marginTop: 10 }}>{w.surprise.home} {w.surprise.score} {w.surprise.away}</div>
        <div style={{ display: "flex", fontSize: 28, color: "#8a9bb0", marginTop: 8 }}>Modell gab dem Ausgang nur {pc(w.surprise.prob)}</div></div> : <div style={{ display: "flex" }} />}
      <div style={{ display: "flex", fontSize: 24, color: "#8a9bb0", lineHeight: 1.4 }}>Auswertung von Modell-Vorhersagen. Keine Wettberatung, keine Gewinngarantie. 18+</div>
    </div>
  ), { width: 1080, height: 1350 });
}
