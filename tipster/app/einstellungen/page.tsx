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
    <div className="note" style={{ marginTop: 10 }}>Pünktliche Erinnerungen vor Anpfiff sind noch nicht eingeschaltet. Die Glocke merkt Events trotzdem in Meine Tipps; sobald die Zustellung läuft, zeigt die App das an der Glocke an.</div>
    <h2>Darstellung</h2><div className="scroll"><ThemeToggle /><SpoilerToggle /></div>
    <div className="v-src">Hell oder dunkel und der Spoiler-Schutz gelten nur für dieses Gerät. Uhrzeiten richten sich nach der Zeitzone deines Geräts.</div></>);
}
