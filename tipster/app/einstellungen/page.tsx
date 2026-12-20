import { Top } from "@/components/Ui";
import TelegramLink from "@/components/TelegramLink";
import ThemeToggle from "@/components/Theme";
import SpoilerToggle from "@/components/Spoiler";
/** Einstellungen dieses Geräts. Die Farben sind fester Teil der Marke, eine eigene Akzentfarbe gibt es nicht mehr. */
export default function Einstellungen() {
  return (<><Top /><div className="hero"><small>Auf diesem Gerät</small><h1>Einstellungen</h1></div>
    <h2>Erinnerungen und Endstände</h2><TelegramLink />
    <div className="note" style={{ marginTop: 10 }}>Erinnerungen vor Anpfiff brauchen einen Zeitgeber, der alle paar Minuten die App aufruft. Das kostenlose Vercel-Paket erlaubt nur einen Aufruf pro Tag. Bis das eingerichtet ist, kommen Erinnerungen nicht pünktlich an. Die Glocke merkt sich das Spiel trotzdem in Meine Tipps.</div>
    <h2>Darstellung</h2><div className="scroll"><ThemeToggle /><SpoilerToggle /></div>
    <div className="v-src">Hell oder dunkel und der Spoiler-Schutz gelten nur für dieses Gerät. Uhrzeiten richten sich nach der Zeitzone deines Geräts.</div></>);
}
