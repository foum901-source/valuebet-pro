import { redirect } from "next/navigation";
/** Creator ist seit V6.2 ein eigener Hauptbereich. Ältere Links führen dorthin. */
export default function OldCreator() { redirect("/creator"); }
