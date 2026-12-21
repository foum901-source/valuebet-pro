import { Top } from "@/components/Ui";
import GuestNote from "@/components/GuestNote";
import { GroupsHome } from "@/components/social/Groups";
import { isGuest } from "@/lib/guest";
export const dynamic = "force-dynamic";
/** Gruppen: jeder mit Profil gründet selbst (öffentlich, privat, geschlossen), ohne Freigabe durch den Betreiber. */
export default async function Gruppen() {
  return <><Top refresh="off" /><header className="v-ph"><h1>Gruppen</h1><span className="mu">Eigene Communitys für Freunde, Vereine und Tipprunden</span></header>{(await isGuest()) ? <GuestNote what="Gruppen" /> : <GroupsHome />}</>;
}
