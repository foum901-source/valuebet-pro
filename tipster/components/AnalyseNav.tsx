"use client";
import Link from "@/components/Link";
import { useViewer } from "@/components/Viewer";
import { SUB } from "@/lib/navtree";
/** Unterpunkte der Analysen als Reiter oben auf jeder Analyse-Seite (dieselbe Liste wie in Leiste und Menü). Gäste der Vorschau sehen nur die lesenden Bereiche. */
export default function AnalyseNav({ cur }: { cur: string }) {
  const { guest } = useViewer();
  return <nav className="v-tabsbar" aria-label="Analysen">{SUB.analysen.filter((x) => !guest || x.guest).map((x) => <Link key={x.id} href={x.h} className={`v-tab${x.id === cur ? " on" : ""}`} aria-current={x.id === cur ? "page" : undefined}>{x.t}</Link>)}</nav>;
}
