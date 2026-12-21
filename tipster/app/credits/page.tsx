import { Top } from "@/components/Ui";
import GuestNote from "@/components/GuestNote";
import Shop from "@/components/social/Shop";
import { isGuest } from "@/lib/guest";
export const dynamic = "force-dynamic";
export default async function Credits() {
  return <><Top refresh="off" /><header className="v-ph"><h1>Fan Credits</h1><span className="mu">Verdienen mit Tipps, Beiträgen und Herausforderungen, einlösen für Profil-Extras. Credits sind Punkte ohne Geldwert</span></header>{(await isGuest()) ? <GuestNote what="Fan Credits" /> : <Shop />}</>;
}
