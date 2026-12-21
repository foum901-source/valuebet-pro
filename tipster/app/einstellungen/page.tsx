import { Top } from "@/components/Ui";
import TelegramLink from "@/components/TelegramLink";
import ThemeToggle from "@/components/Theme";
import SpoilerToggle from "@/components/Spoiler";
import { MySportsLink } from "@/components/SportPicker";
/** Einstellungen dieses Geräts. Die Farben sind fester Teil der Marke, eine eigene Akzentfarbe gibt es nicht mehr. */
export default function Einstellungen() {
  return (<><Top refresh="off" /><div className="hero"><small>Auf diesem Gerät</small><h1>Einstellungen</h1></div>
    <h2>Meine Sportarten</h2><div className="v-links"><MySportsLink /></div>
    <div className="v-src" style={{ marginBottom: 12 }}>Heute, Live, Ligen und Nachrichten zeigen zuerst nur diese Sportarten. Über „Alle“ bleibt jede Sportart mit einem Tipp erreichbar. Was du selbst gemerkt hast, bleibt immer sichtbar.</div>
    <h2>Erinnerungen und Endstände</h2><TelegramLink />
    <div className="note" style={{ marginTop: 10 }}>Erinnerungen vor Anpfiff brauchen einen Zeitgeber, der alle paar Minuten die App aufruft. Das kostenlose Vercel-Paket erlaubt nur einen Aufruf pro Tag. Bis das eingerichtet ist, kommen Erinnerungen nicht pünktlich an. Die Glocke merkt sich das Spiel trotzdem in Meine Tipps.</div>
    <h2>Darstellung</h2><div className="scroll"><ThemeToggle /><SpoilerToggle /></div>
    <div className="v-src">Hell oder dunkel und der Spoiler-Schutz gelten nur für dieses Gerät. Uhrzeiten richten sich nach der Zeitzone deines Geräts.</div></>);
}
