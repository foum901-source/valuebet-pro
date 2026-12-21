"use client";
import { useState } from "react";
import { Composer, Feed } from "@/components/social/Post";
/** Startseite der Community: Eingabefeld oben, darunter der Feed. Neuer Beitrag lädt den Feed neu. */
export default function CommunityHome({ tab }: { tab?: string }) {
  const [nick, setNick] = useState<string | null | undefined>(undefined), [k, setK] = useState(0);
  return <>
    <Composer nick={nick} onPosted={() => setK(k + 1)} />
    <Feed key={k} initialTab={tab} onNick={setNick} />
  </>;
}
