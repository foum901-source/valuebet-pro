"use client";
import Link from "@/components/Link";
import { useViewer } from "@/components/Viewer";
const ITEMS = [
  { id: "spiele", h: "/analysen", t: "Spiele", guest: true }, { id: "guete", h: "/bilanz", t: "Modellgüte", guest: true }, { id: "creator", h: "/analysen/creator", t: "Creator", guest: true },
  { id: "rueckblick", h: "/rueckblick", t: "Wochenrückblick", guest: false }, { id: "werkzeuge", h: "/analysen/werkzeuge", t: "Modellwerte", guest: false }, { id: "value", h: "/value", t: "Marktquoten · Premium", guest: false }, { id: "chat", h: "/chat", t: "Frag Tipster", guest: false },
] as const;
/** Unterbereiche der Analysen. Gäste der Vorschau sehen nur die lesenden Bereiche. */
export default function AnalyseNav({ cur }: { cur: (typeof ITEMS)[number]["id"] }) {
  const { guest } = useViewer();
  return <nav className="v-tabsbar" aria-label="Analysen">{ITEMS.filter((x) => !guest || x.guest).map((x) => <Link key={x.id} href={x.h} className={`v-tab${x.id === cur ? " on" : ""}`} aria-current={x.id === cur ? "page" : undefined}>{x.t}</Link>)}</nav>;
}
