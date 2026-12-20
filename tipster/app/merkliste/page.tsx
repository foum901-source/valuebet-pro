import { redirect } from "next/navigation";
/** Die frühere Merkliste ist in Meine Tipps aufgegangen (Filter Favoriten). Alte Links bleiben gültig. */
export default function Merkliste() { redirect("/meine-tipps?f=fav"); }
