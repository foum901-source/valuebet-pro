"use client";
import { useEffect, useState } from "react";
import { setTheme } from "@/components/Shell";
/** Hell/Dunkel nur auf diesem Gerät (localStorage "tp_theme"). Standard: hell (Elfenbein mit Aubergine). */
export default function ThemeToggle() {
  const [t, setT] = useState<"dark" | "light">("light");
  useEffect(() => { setT(document.documentElement.dataset.theme === "dark" ? "dark" : "light"); }, []);
  const flip = () => { const n = t === "dark" ? "light" : "dark"; setT(n); setTheme(n); };
  return <button type="button" className="pill" aria-pressed={t === "dark"} onClick={flip}>{t === "dark" ? "Hell" : "Dunkel"}</button>;
}
