"use client";
import { useEffect, useState } from "react";
/** Hell/Dunkel nur auf diesem Gerät (localStorage "tp_theme"). Standard: hell (weiß mit schwarzer Schrift). */
export default function ThemeToggle() {
  const [t, setT] = useState<"dark" | "light">("light");
  useEffect(() => { setT(document.documentElement.dataset.theme === "dark" ? "dark" : "light"); }, []);
  const flip = () => { const n = t === "dark" ? "light" : "dark"; setT(n); document.documentElement.dataset.theme = n; try { localStorage.setItem("tp_theme", n); } catch { /* ohne Speicher gilt nur für diese Sitzung */ } const m = document.querySelector('meta[name="theme-color"]'); m?.setAttribute("content", n === "light" ? "#ffffff" : "#000000"); };
  return <button type="button" className="pill" aria-pressed={t === "dark"} onClick={flip}>{t === "dark" ? "Hell" : "Dunkel"}</button>;
}
