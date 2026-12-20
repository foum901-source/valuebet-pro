"use client";
import { useEffect, useRef, useState } from "react";
import { monogram } from "@/lib/sport";
const PX = { sm: 22, md: 32, lg: 56 } as const;
/** Wappen einer Mannschaft oder Person: die eine gemeinsame Teamkomponente für Liste, Tabelle, Suche und Detail.
 *  Ohne Bild, ohne Bildfreigabe oder wenn das Bild nicht lädt, erscheint ein Monogramm in der Formensprache der App. */
export function Crest({ name, logo, size = "sm" }: { name: string; logo?: string; size?: keyof typeof PX }) {
  const cls = `crest${size === "sm" ? "" : ` c-${size}`}`, ok = !!logo && /^https:\/\/[a-z0-9.-]+\//i.test(logo), ref = useRef<HTMLImageElement>(null), [bad, setBad] = useState(false);
  // Ein Bild kann schon vor dem Start der Seite fehlgeschlagen sein; dann meldet es keinen Fehler mehr.
  useEffect(() => { setBad(false); const i = ref.current; if (i && i.complete && i.naturalWidth === 0) setBad(true); }, [logo]);
  if (ok && !bad) return <img ref={ref} src={logo} alt="" className={cls} width={PX[size]} height={PX[size]} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBad(true)} />;
  const m = monogram(name);
  return <span className={`${cls} mono t${m.tone}`} aria-hidden="true"><i>{m.text}</i></span>;
}
