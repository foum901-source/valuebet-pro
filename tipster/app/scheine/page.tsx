import { Top } from "@/components/Ui";
import { SlipPanel } from "@/components/Schein";
export default function Scheine() {
  return <><Top refresh="off" /><div className="hero"><small>Nur auf diesem Gerät</small><h1>Meine Scheine</h1></div><SlipPanel /></>;
}
