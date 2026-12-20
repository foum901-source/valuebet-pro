"use client";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
/** Zurück-Knopf auf jeder Unterseite: erst Browser-Verlauf, sonst die übergeordnete Seite. */
export default function Back() {
  const p = usePathname(), r = useRouter();
  if (p === "/" || p.startsWith("/zugang")) return null;
  const parent = p.split("/").filter(Boolean).slice(0, -1);
  return <button type="button" className="back" onClick={() => (window.history.length > 1 ? r.back() : r.push("/" + parent.join("/")))}><Icon n="back" />Zurück</button>;
}
