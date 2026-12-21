import { notFound } from "next/navigation";
import { Top } from "@/components/Ui";
import ProfileView from "@/components/social/ProfileView";
import GuestNote from "@/components/GuestNote";
import { isGuest } from "@/lib/guest";
export const dynamic = "force-dynamic";
/** Profil-URL je Person (/u/Name). Creator teilen sie als ihre persönliche Seite. */
export default async function Nutzer({ params }: { params: Promise<{ nick: string }> }) {
  const nick = decodeURIComponent((await params).nick);
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,19}$/u.test(nick)) notFound();
  if (await isGuest()) return <><Top refresh="off" /><GuestNote what="Profile" /></>;
  return <><Top refresh="off" /><ProfileView nick={nick} /></>;
}
