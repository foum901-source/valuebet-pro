import { notFound } from "next/navigation";
import { Top } from "@/components/Ui";
import GuestNote from "@/components/GuestNote";
import { InviteView } from "@/components/social/Groups";
import { isGuest } from "@/lib/guest";
export const dynamic = "force-dynamic";
/** Einladungslink einer Gruppe. Ohne freigegebenes Gerät zuerst Zugang anfragen. */
export default async function Einladung({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Za-z0-9_-]{12,40}$/.test(code)) notFound();
  return <><Top refresh="off" />{(await isGuest()) ? <GuestNote what="Gruppeneinladungen" /> : <InviteView code={code} />}</>;
}
