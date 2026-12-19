import { Top } from "@/components/Ui";
import Credits from "@/components/Credits";
import TippBoard from "@/components/TippBoard";
export default function Tippspiel() {
  return <><Top /><div className="hero"><small>Nur Punkte, kein Geld</small><h1>Tippspiel</h1><p>Tippe Spiele, sammle Punkte, steige im Level auf.</p></div><Credits /><TippBoard /></>;
}
