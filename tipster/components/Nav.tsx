"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
const ICONS: Record<string, string> = {"/": "<path d=\"M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z\"/>", "/value": "<path d=\"M6 3h12l3 6-9 12L3 9z\"/><path d=\"M3 9h18\"/>", "/chat": "<path d=\"M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.4A8 8 0 1 1 21 12z\"/>", "/bilanz": "<path d=\"M4 20V10M10 20V4M16 20v-7M22 20H2\"/>", "/ligen": "<path d=\"M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3\"/>", "/nachrichten": "<path d=\"M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM19 8h2v10a2 2 0 0 1-2 2M9 8h6M9 12h6M9 16h4\"/>", "/news": "<circle cx=\"12\" cy=\"12\" r=\"2\"/><path d=\"M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2\"/>", "/admin": "<path d=\"M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z\"/>"};
const items = [{ h: "/", i: "🏠", t: "Heute" }, { h: "/value", i: "💎", t: "Value" }, { h: "/chat", i: "💬", t: "Chat" }, { h: "/bilanz", i: "📊", t: "Bilanz" }, { h: "/ligen", i: "🏆", t: "Ligen" }, { h: "/nachrichten", i: "📰", t: "News" }, { h: "/news", i: "📡", t: "Quellen" }];
export default function Nav() {
  const p = usePathname(), [admin, setAdmin] = useState(false);
  useEffect(() => { fetch("/api/zugang/status", { cache: "no-store" }).then((r) => r.json()).then((j) => setAdmin(!!j.admin)).catch(() => {}); }, []);
  const all = admin ? [...items, { h: "/admin", i: "", t: "Admin" }] : items;
  return (
    <nav className="bottom">
      {all.map((x) => (
        <Link key={x.h} href={x.h} className={(x.h === "/" ? p === "/" : p.startsWith(x.h)) ? "on" : ""}>
          <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[x.h] ?? "" }} />{x.t}
        </Link>
      ))}
    </nav>
  );
}
