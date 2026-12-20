"use client";
import NextLink from "next/link";
import type { ComponentProps } from "react";
import Pending from "@/components/Pending";
/** Der Link der App: verhält sich wie der Link von Next.js und zeigt nach dem Antippen den Fortschritt, solange die neue Ansicht lädt (components/Pending.tsx).
 *  Alle Seiten und Bausteine nehmen diesen Link, nicht den von Next.js direkt (Wächter: tests/v6-navigation.test.ts). */
export default function Link({ children, ...p }: ComponentProps<typeof NextLink>) {
  return <NextLink {...p}>{children}<Pending /></NextLink>;
}
