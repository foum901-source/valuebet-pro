import { Top } from "@/components/Ui";
import GuestNote from "@/components/GuestNote";
import CreatorHub from "@/components/social/Creator";
import { isGuest } from "@/lib/guest";
export const dynamic = "force-dynamic";
/** Creator (V7): echte Creator-Profile, Bewerbung mit Prüfung, Dashboard. Keine Demo-Beispiele mehr in der normalen Ansicht. */
export default async function Creator() {
  return <><Top refresh="off" /><header className="v-ph"><h1>Creator</h1><span className="mu">Sport-Creator mit eigener Community und nachvollziehbarer Prognosehistorie</span></header>{(await isGuest()) ? <GuestNote what="den Creator-Bereich" /> : <CreatorHub />}</>;
}
