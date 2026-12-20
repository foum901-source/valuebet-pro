import { redirect } from "next/navigation";
/** Live-Ansicht: die Tagesliste, gefiltert auf laufende Spiele. */
export default function Live() { redirect("/?live=1"); }
