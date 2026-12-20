import { cookies } from "next/headers";
import { Top } from "@/components/Ui";
import DemoPoster from "@/components/DemoPoster";
import FightNight from "@/components/FightNight";
import { buildDemo } from "@/lib/demo";
import { TZ_COOKIE, validTz } from "@/lib/tz";
export const dynamic = "force-dynamic";
export const metadata = { title: "Demo-Kampfabend", robots: { index: false, follow: false } };
/** Fight Night Center der Demo: Plakat des Hauptkampfs, Fightcard in aktueller Reihenfolge, Glocke am Vorkampf und eigene Rundenwertung. */
export default async function Kampfabend() {
  const tz = validTz((await cookies()).get(TZ_COOKIE)?.value), d = buildDemo(new Date()), main = d.events.find((e) => e.id === "demo:f6")!;
  return (<><Top /><div className="v-demo">Demo · Beispieldaten. Der Kampfabend „{d.cardInfo.name}“ in {d.cardInfo.city} ist erfunden.</div>
    <div className="hero"><small>Kampfabend · MMA</small><h1>{d.cardInfo.name}</h1><p>Sechs Kämpfe. Der vierte läuft, die letzten beiden haben keine bestätigte Startzeit.</p></div>
    <DemoPoster e={main} tz={tz} /><FightNight card={d.card} events={d.events} tz={tz} /></>);
}
