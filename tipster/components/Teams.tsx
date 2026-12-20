"use client";
import { useEffect, useState, type ReactNode } from "react";
import { SIcon } from "@/components/SportIcon";
import { TEAM_KEY, TEAM_EVENT, parseTeams, toggleTeam } from "@/lib/teams";
function useTeams(): string[] {
  const [t, set] = useState<string[]>([]);
  useEffect(() => { const u = () => { try { set(parseTeams(localStorage.getItem(TEAM_KEY))); } catch { set([]); } }; u(); window.addEventListener(TEAM_EVENT, u); window.addEventListener("storage", u); return () => { window.removeEventListener(TEAM_EVENT, u); window.removeEventListener("storage", u); }; }, []);
  return t;
}
/** Team merken oder entfernen. Wirkt nur auf diesem Gerät. */
export function TeamStar({ team, big }: { team: string; big?: boolean }) {
  const teams = useTeams(), on = teams.includes(team);
  const flip = (e: React.SyntheticEvent) => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem(TEAM_KEY, JSON.stringify(toggleTeam(parseTeams(localStorage.getItem(TEAM_KEY)), team))); } catch { /* Speicher gesperrt */ } window.dispatchEvent(new Event(TEAM_EVENT)); };
  if (big) return <button type="button" className={`ib${on ? " on" : ""}`} aria-pressed={on} aria-label={on ? `${team} nicht mehr merken` : `${team} merken`} onClick={flip}><SIcon n="stern" fill={on} /></button>;
  return <button type="button" className="tstar" aria-pressed={on} aria-label={on ? `${team} nicht mehr merken` : `${team} merken`} onClick={flip}>{on ? "★" : "☆"}</button>;
}
/** Spiele der gemerkten Teams ganz oben. Ohne gemerktes Team in dieser Ansicht erscheint nichts. */
export function MyTeams({ items }: { items: { id: string; home: string; away: string; node: ReactNode }[] }) {
  const teams = useTeams(), mine = items.filter((x) => teams.includes(x.home) || teams.includes(x.away));
  if (!mine.length) return null;
  return <section className="lgbox"><div className="tgroup">Meine Teams</div>{mine.map((x) => <div key={x.id}>{x.node}</div>)}</section>;
}
