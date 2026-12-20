"use client";
import { useEffect, useState } from "react";

type Balance = { aktiv: boolean; balance?: number; hinweis?: string };

export default function Credits() {
  const [s, setS] = useState<Balance | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/credits", { cache: "no-store", signal: controller.signal })
      .then((r) => r.ok ? r.json() : null)
      .then((data) => { if (!controller.signal.aborted) setS(data); })
      .catch(() => { if (!controller.signal.aborted) setS({ aktiv: false }); });
    return () => controller.abort();
  }, []);
  if (!s?.aktiv || typeof s.balance !== "number") return null;
  return (<div className="card">
    <div className="row"><b>Credits</b><b>{s.balance}</b></div>
    <div className="mu">Du verdienst Credits mit richtigen Tipps. Sie haben keinen Geldwert. Die Berechnung berücksichtigt Tipps aus den letzten 200 Tagen.</div>
    <div className="mu" style={{ marginTop: 8 }}>{s.hinweis || "Der Shop ist in Vorbereitung."}</div>
  </div>);
}
