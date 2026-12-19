"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
const items = [{ h: "/", i: "🏠", t: "Heute" }, { h: "/value", i: "💎", t: "Value" }, { h: "/chat", i: "💬", t: "Chat" }, { h: "/bilanz", i: "📊", t: "Bilanz" }, { h: "/ligen", i: "🏆", t: "Ligen" }, { h: "/nachrichten", i: "📰", t: "News" }, { h: "/news", i: "📡", t: "Quellen" }];
export default function Nav() {
  const p = usePathname(), [admin, setAdmin] = useState(false);
  useEffect(() => { fetch("/api/zugang/status", { cache: "no-store" }).then((r) => r.json()).then((j) => setAdmin(!!j.admin)).catch(() => {}); }, []);
  const all = admin ? [...items, { h: "/admin", i: "🛠", t: "Admin" }] : items;
  return (
    <nav className="bottom">
      {all.map((x) => (
        <Link key={x.h} href={x.h} className={(x.h === "/" ? p === "/" : p.startsWith(x.h)) ? "on" : ""}>
          <span>{x.i}</span>{x.t}
        </Link>
      ))}
    </nav>
  );
}
