import { Top } from "@/components/Ui";
import Moderation from "@/components/social/Moderation";
export const dynamic = "force-dynamic";
/** Moderationsbereich. Rechte prüft die Schnittstelle (Moderatoren, Admins). */
export default function ModerationPage() {
  return <><Top refresh="off" /><header className="v-ph"><h1>Moderation</h1><span className="mu">Meldungen, Creator, Sperren, Protokoll</span></header><Moderation /></>;
}
