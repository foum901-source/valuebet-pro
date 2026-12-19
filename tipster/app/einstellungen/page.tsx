import { Top } from "@/components/Ui";
import TelegramLink from "@/components/TelegramLink";
import ThemeToggle from "@/components/Theme";
import AccentPicker from "@/components/Accent";
import SpoilerToggle from "@/components/Spoiler";
export default function Einstellungen() {
  return <><Top /><div className="hero"><small>Dein Gerät</small><h1>Einstellungen</h1></div>
    <h2>Erinnerungen und Endstände</h2><TelegramLink />
    <div className="note" style={{ marginTop: 10 }}>Erinnerungen vor Anpfiff brauchen einen Zeitgeber, der alle paar Minuten die App aufruft. Das kostenlose Vercel-Paket erlaubt nur einen Aufruf pro Tag. Bis das eingerichtet ist, kommen Erinnerungen nicht pünktlich an.</div>
    <h2>Darstellung</h2><div className="scroll"><ThemeToggle /><SpoilerToggle /></div>
    <h2>Akzentfarbe</h2><AccentPicker /></>;
}
