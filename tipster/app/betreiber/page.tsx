import { Top } from "@/components/Ui";
import Operator from "@/components/social/Operator";
export const dynamic = "force-dynamic";
export default function Betreiber() {
  return <><Top refresh="off" /><header className="v-ph"><h1>Betreiber-Dashboard</h1><span className="mu">Nur echte, gezählte Werte</span></header><Operator /></>;
}
