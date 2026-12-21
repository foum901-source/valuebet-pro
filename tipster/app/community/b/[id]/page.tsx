import { notFound } from "next/navigation";
import { Top } from "@/components/Ui";
import PostView from "@/components/social/PostView";
import { isGuest } from "@/lib/guest";
import GuestNote from "@/components/GuestNote";
export const dynamic = "force-dynamic";
/** Einzelner Beitrag mit seiner Diskussion. Sichtbarkeit prüft die Schnittstelle (Gruppe, privates Profil). */
export default async function Beitrag({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  if (await isGuest()) return <><Top refresh="off" /><GuestNote what="Beiträge und Diskussionen" /></>;
  return <><Top refresh="off" /><PostView id={id} /></>;
}
