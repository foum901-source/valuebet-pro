"use client";
import { useEffect, useRef, useState } from "react";
import { SIcon } from "@/components/SportIcon";
import { SportArt } from "@/components/SportArt";
import { toast, useViewer } from "@/components/Viewer";
import { useDialog } from "@/components/useDialog";
import { mineLabel, normMine } from "@/lib/prefs";
import { LIVE_SPORTS, SPORTS, type SportKey } from "@/lib/sport";
const ALL: SportKey[] = SPORTS.map((s) => s.key);
/** Öffnet die Auswahl "Meine Sportarten" von überall in der App. */
export const openSportPicker = () => window.dispatchEvent(new Event("v-sports"));
/** "Alle Sportarten" oder eine eigene Auswahl aus den sieben Sportarten. Speichert nichts selbst.
 *  Solange "Alle" gilt, wählt ein Tipp auf eine Sportart genau diese eine (ein Tipp reicht für "nur Fußball"). Danach kommen weitere mit je einem Tipp dazu oder wieder weg. */
export function SportChoice({ value, onChange }: { value: SportKey[]; onChange: (v: SportKey[]) => void }) {
  const all = value.length === ALL.length;
  const flip = (k: SportKey) => onChange(all ? [k] : ALL.filter((x) => (x === k ? !value.includes(k) : value.includes(x))));
  return (<div className="v-pick" role="group" aria-label="Sportarten">
    <button type="button" className={`v-pk all${all ? " on" : ""}`} aria-pressed={all} onClick={() => onChange([...ALL])}><SportArt s="alle" size={26} /><span>Alle Sportarten</span><i aria-hidden="true">{all && <SIcon n="check" />}</i></button>
    {SPORTS.map((s) => { const on = !all && value.includes(s.key); return (<button key={s.key} type="button" className={`v-pk${on ? " on" : ""}`} aria-pressed={on} data-sport={s.key} onClick={() => flip(s.key)}>
      <SportArt s={s.key} size={26} /><span>{s.label}{!LIVE_SPORTS.includes(s.key) && <small>nur Demo</small>}</span><i aria-hidden="true">{on && <SIcon n="check" />}</i></button>); })}
  </div>);
}
/** Fragt beim ersten Öffnen einmal nach den Sportarten (überspringbar, vorausgewählt sind alle) und öffnet sich später über "Meine Sportarten".
 *  Gespeichert wird nur auf diesem Gerät. Jede Sportart bleibt über "Alle" erreichbar, auch wenn sie nicht gewählt ist. */
export default function SportSetup() {
  const { mine, chosen, saveMine } = useViewer();
  const [open, setOpen] = useState(!chosen), [first, setFirst] = useState(!chosen), [val, setVal] = useState<SportKey[]>(() => mine ?? [...ALL]);
  const box = useRef<HTMLDivElement>(null), cur = useRef(mine);
  cur.current = mine;
  useEffect(() => { const on = () => { setVal(cur.current ?? [...ALL]); setFirst(false); setOpen(true); }; window.addEventListener("v-sports", on); return () => window.removeEventListener("v-sports", on); }, []);
  const skip = () => { if (first) saveMine(null); setOpen(false); };
  const save = () => { if (!val.length) return; const m = normMine(val); saveMine(m); setOpen(false); if (!first) toast(`Meine Sportarten: ${mineLabel(m)}`); };
  useDialog(open, box, skip);
  if (!open) return null;
  // Ein Tipp neben den Dialog schließt ihn nur. Gemerkt wird erst mit "Überspringen", Escape oder "Übernehmen": Ein versehentlicher Tipp beendet die erste Abfrage nicht für immer.
  return (<><div className="v-dlgbg" onClick={() => setOpen(false)} />
    <div ref={box} className="v-dlg" role="dialog" aria-modal="true" aria-labelledby="v-sp-h" data-dialog="sportarten">
      <h2 id="v-sp-h">{first ? "Welche Sportarten interessieren dich?" : "Meine Sportarten"}</h2>
      <p>Die App zeigt dir dann überall zuerst diese Sportarten. Alle anderen bleiben einen Tipp entfernt. Gespeichert wird nur auf diesem Gerät.</p>
      <SportChoice value={val} onChange={setVal} />
      <p className="hint" role="status">{val.length === 0 ? "Wähle mindestens eine Sportart oder „Alle Sportarten“." : val.length < ALL.length && val.some((k) => !LIVE_SPORTS.includes(k)) ? "Für MMA, Boxen, Tennis und E-Sport gibt es noch keine echten Daten. Dort siehst du vorerst die gekennzeichnete Demo." : val.length === ALL.length ? "Tippe auf eine Sportart, um nur diese zu sehen. Weitere kommen mit je einem Tipp dazu." : " "}</p>
      <div className="act"><button type="button" className="btn ghost" onClick={skip}>{first ? "Überspringen" : "Abbrechen"}</button><button type="button" className="btn" data-autofocus disabled={val.length === 0} onClick={save}>Übernehmen</button></div>
    </div></>);
}
/** Erster Eintrag der Sportleiste (Heute, Live, Nachrichten): öffnet die Auswahl. */
export function EditSportsChip({ label }: { label: string }) {
  return <button type="button" className="v-sp ed" data-edit-sports="1" aria-label={label} title="Meine Sportarten" onClick={openSportPicker}><SIcon n="zahnrad" />Auswahl</button>;
}
/** Kleiner Knopf, der die Auswahl öffnet (für Seiten, die sonst ohne eigenen Code im Browser auskommen). */
export function EditSportsButton({ has }: { has: boolean }) {
  return <button type="button" className="pill" data-edit-sports="1" onClick={openSportPicker}>{has ? "Auswahl ändern" : "Meine Sportarten wählen"}</button>;
}
/** Zeile "Meine Sportarten" für Profil, Einstellungen und Menü: zeigt die aktuelle Auswahl und öffnet den Dialog. */
export function MySportsLink({ onOpen }: { onOpen?: () => void }) {
  const { mine } = useViewer();
  return (<button type="button" className="v-link v-linkbtn" onClick={() => { onOpen?.(); openSportPicker(); }}><SIcon n="zahnrad" /><span><b>Meine Sportarten</b><small>{mineLabel(mine)}</small></span><span className="go"><SIcon n="chev" size={18} /></span></button>);
}
