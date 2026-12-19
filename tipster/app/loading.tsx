import { LogoMark } from "@/components/Ui";
export default function Loading() {
  return <div className="loadlogo" role="status" aria-live="polite"><div className="pulse"><LogoMark /></div><span className="mu">Lädt …</span></div>;
}
