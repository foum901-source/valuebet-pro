import { Top } from "@/components/Ui";
import GuestNote from "@/components/GuestNote";
import { ActivityCenter } from "@/components/social/Activity";
import { isGuest } from "@/lib/guest";
export const dynamic = "force-dynamic";
export default async function Aktivitaet() {
  return <><Top refresh="off" /><header className="v-ph"><h1>Aktivität</h1><span className="mu">Antworten, Reaktionen, Erwähnungen, Follower, Anfragen und Ergebnisse</span></header>{(await isGuest()) ? <GuestNote what="das Aktivitätszentrum" /> : <ActivityCenter />}</>;
}
