"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "@/components/Link";
import { PostCard, type FeedPost } from "@/components/social/Post";
import Thread from "@/components/social/Thread";
import { api } from "@/components/social/ui";
export default function PostView({ id }: { id: string }) {
  const [d, setD] = useState<{ ok: boolean; status: number; post?: FeedPost } | null>(null);
  const load = useCallback(async () => { const r = await api<{ posts?: FeedPost[] }>(`/api/beitraege?id=${id}`); setD({ ok: r.ok, status: r.status, post: r.j.posts?.[0] }); }, [id]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div className="v-skel big" />;
  if (!d.ok || !d.post) return <div className="note">{d.status === 404 ? "Diesen Beitrag gibt es nicht oder er ist nur für Mitglieder sichtbar." : "Der Beitrag ist gerade nicht erreichbar."} <Link href="/community" style={{ fontWeight: 600 }}>Zur Community</Link></div>;
  return <><PostCard p={d.post} onChange={load} full /><h2 className="v-h2" id="kommentare">Diskussion</h2><Thread post={id} title="Diskussion zum Beitrag" empty="Noch keine Kommentare. Schreib den ersten." share={`/community/b/${id}`} /></>;
}
