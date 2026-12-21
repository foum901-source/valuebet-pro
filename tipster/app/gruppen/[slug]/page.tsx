import { notFound } from "next/navigation";
import { Top } from "@/components/Ui";
import GuestNote from "@/components/GuestNote";
import { GroupView } from "@/components/social/Groups";
import { isGuest } from "@/lib/guest";
export const dynamic = "force-dynamic";
export default async function Gruppe({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) notFound();
  return <><Top refresh="off" />{(await isGuest()) ? <GuestNote what="Gruppen" /> : <GroupView slug={slug} />}</>;
}
