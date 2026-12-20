import LeagueNav from "@/components/LeagueNav";
/** Ligen: auf breiten Bildschirmen bleibt links die gegliederte Liste der Wettbewerbe stehen, rechts steht die gewählte Liga. Schmal: erst die Liste, dann die Liga mit Zurück. */
export default function LigenLayout({ children }: { children: React.ReactNode }) {
  return <div className="v-split v-lg"><aside className="v-list v-side"><div className="v-top"><h1 style={{ fontSize: 30 }}>Ligen</h1></div><LeagueNav /></aside><div className="v-main">{children}</div></div>;
}
