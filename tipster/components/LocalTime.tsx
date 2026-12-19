"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_TZ, TZ_COOKIE, timeIn, whenIn, validTz } from "@/lib/tz";
/** Zeitzone des Geräts. Beim ersten Rendern Berlin (wie der Server), danach die echte Zeitzone der Person. */
export function useTz(): string {
  const [tz, setTz] = useState(DEFAULT_TZ);
  useEffect(() => { setTz(validTz(Intl.DateTimeFormat().resolvedOptions().timeZone)); }, []);
  return tz;
}
/** Anstoßzeit in der Zeitzone der Person. mode "when": heute nur Uhrzeit, sonst mit Wochentag und Datum. */
export function LocalTime({ iso, mode = "time" }: { iso: string; mode?: "time" | "when" }) {
  const tz = useTz();
  return <span suppressHydrationWarning>{mode === "when" ? whenIn(iso, tz) : timeIn(iso, tz)}</span>;
}
/** Merkt die Zeitzone des Geräts in einem Cookie (nur die Zeitzone, nichts Persönliches), damit der Server die Tage richtig schneidet. */
export function TzSync() {
  const router = useRouter();
  useEffect(() => {
    const tz = validTz(Intl.DateTimeFormat().resolvedOptions().timeZone);
    const cur = document.cookie.split("; ").find((c) => c.startsWith(`${TZ_COOKIE}=`))?.split("=")[1];
    if (decodeURIComponent(cur ?? "") !== tz) { document.cookie = `${TZ_COOKIE}=${encodeURIComponent(tz)}; path=/; max-age=31536000; SameSite=Lax`; if (tz !== DEFAULT_TZ || cur) router.refresh(); }
  }, [router]);
  return null;
}
