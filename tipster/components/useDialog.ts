"use client";
import { useEffect, useRef, type RefObject } from "react";
/** Verhalten eines modalen Dialogs: Fokus hinein, Tab bleibt im Dialog, Escape schließt, danach geht der Fokus zurück zum Auslöser. */
export function useDialog(open: boolean, box: RefObject<HTMLElement | null>, onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const list = () => (box.current ? Array.from(box.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input")).filter((x) => x.offsetParent !== null) : []);
    (box.current?.querySelector<HTMLElement>("[data-autofocus]") ?? list()[0])?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close.current(); return; }
      if (e.key !== "Tab") return;
      const f = list(), cur = document.activeElement;
      if (!f.length) return;
      if (e.shiftKey && (cur === f[0] || !box.current?.contains(cur))) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (cur === f[f.length - 1] || !box.current?.contains(cur))) { e.preventDefault(); f[0].focus(); }
    };
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("keydown", k); if (opener?.isConnected) opener.focus(); };
  }, [open, box]);
}
