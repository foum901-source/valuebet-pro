"use client";
import { useEffect, useState } from "react";
/** Hell/Dunkel nur auf diesem Gerät (localStorage "tp_theme"). Standard: dunkel. */
export default function ThemeToggle() {
  const [t, setT] = useState<"dark" | "light">("dark");
  useEffect(() => { setT(document.documentElement.dataset.theme === "light" ? "light" : "dark"); }, []);
  const flip = () => { const n = t === "dark" ? "light" : "dark"; setT(n); document.documentElement.dataset.theme = n; try { localStorage.setItem("tp_theme", n); } catch { /* ohne Speicher gilt nur für diese Sitzung */ } const m = document.querySelector('meta[name="theme-color"]'); m?.setAttribute("content", n === "light" ? "#f4f6f9" : "#090d12"); };
  return <button type="button" className="pill" aria-pressed={t === "light"} onClick={flip}>{t === "dark" ? "Hell" : "Dunkel"}</button>;
}
