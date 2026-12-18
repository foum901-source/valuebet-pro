"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const items = [{ h: "/", i: "🏠", t: "Heute" }, { h: "/value", i: "💎", t: "Value" }, { h: "/chat", i: "💬", t: "Chat" }, { h: "/ligen", i: "🏆", t: "Ligen" }, { h: "/news", i: "📡", t: "Quellen" }];
export default function Nav() {
  const p = usePathname();
  return (
    <nav className="bottom">
      {items.map((x) => (
        <Link key={x.h} href={x.h} className={(x.h === "/" ? p === "/" : p.startsWith(x.h)) ? "on" : ""}>
          <span>{x.i}</span>{x.t}
        </Link>
      ))}
    </nav>
  );
}
