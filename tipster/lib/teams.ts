/** Gemerkte Teams liegen nur im Browser dieses Geräts (localStorage), nicht in der Datenbank. */
export const TEAM_KEY = "tp_teams", TEAM_EVENT = "tp-teams", MAX_TEAMS = 40;
const okName = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0 && x.length <= 60 && !/[\u0000-\u001f\u007f<>]/.test(x);
export function parseTeams(raw: string | null): string[] {
  try { const v = JSON.parse(raw ?? "[]"); return Array.isArray(v) ? [...new Set(v.filter(okName))].slice(0, MAX_TEAMS) : []; } catch { return []; }
}
export function toggleTeam(list: string[], team: string): string[] {
  if (!okName(team)) return list;
  return list.includes(team) ? list.filter((x) => x !== team) : [...list, team].slice(-MAX_TEAMS);
}
