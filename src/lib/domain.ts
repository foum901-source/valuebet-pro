/**
 * Gemeinsame Fachtypen für Server und Oberfläche.
 * Jede Information trägt ihre Herkunft (Provenance) und einen Datenstatus.
 */

// ───────────────────────────── Datenstatus ─────────────────────────────

export type DataStatus = 'live' | 'confirmed' | 'calculated' | 'estimated' | 'stale' | 'unconfirmed' | 'unavailable'

export const DATA_STATUS_LABEL: Record<DataStatus, string> = {
  live: 'LIVE',
  confirmed: 'BESTÄTIGT',
  calculated: 'BERECHNET',
  estimated: 'GESCHÄTZT',
  stale: 'VERALTET',
  unconfirmed: 'UNBESTÄTIGT',
  unavailable: 'NICHT VERFÜGBAR',
}

export const DATA_STATUS_HINT: Record<DataStatus, string> = {
  live: 'Wird laufend von der Datenquelle aktualisiert.',
  confirmed: 'Von der Datenquelle als feststehend gemeldet.',
  calculated: 'Von der Analyse-Engine aus den genannten Daten berechnet.',
  estimated: 'Modellschätzung mit Annahmen – keine gesicherte Angabe.',
  stale: 'Die letzte Aktualisierung liegt länger zurück als vorgesehen.',
  unconfirmed: 'Gemeldet, aber nicht offiziell bestätigt.',
  unavailable: 'Für diese Angabe liegt keine Quelle vor.',
}

export interface Provenance {
  /** Technischer Schlüssel der Quelle, z. B. 'espn', 'openligadb', 'oddsapi', 'manual', 'engine', 'ai'. */
  provider: string
  /** Anzeigename der Quelle. */
  providerLabel: string
  /** Zeitpunkt des Abrufs bzw. der Berechnung (ISO). null, wenn nichts vorliegt. */
  fetchedAt: string | null
  status: DataStatus
  /** Kurzer deutscher Hinweis, z. B. warum etwas fehlt. */
  note?: string
}

/** Ein Datenblock mit Herkunft. `data` ist null, wenn nichts vorliegt – es wird nie etwas erfunden. */
export interface Sourced<T> {
  data: T | null
  provenance: Provenance
}

export const unavailable = (provider: string, providerLabel: string, note: string): Sourced<never> => ({
  data: null,
  provenance: { provider, providerLabel, fetchedAt: null, status: 'unavailable', note },
})

// ───────────────────────────── Wettbewerbe, Teams, Spiele ─────────────────────────────

export type CompetitionKind = 'league' | 'cup' | 'international' | 'friendly'

export interface CompetitionRef {
  id: string
  name: string
  shortName?: string | null
  country?: string | null
  kind: CompetitionKind
  logoUrl?: string | null
}

export interface TeamRef {
  id: string
  name: string
  shortName?: string | null
  abbr?: string | null
  logoUrl?: string | null
}

export type MatchPhase = 'scheduled' | 'live' | 'halftime' | 'finished' | 'postponed' | 'cancelled' | 'suspended' | 'unknown'

export interface MatchSide {
  team: TeamRef
  score: number | null
  halfTimeScore?: number | null
  redCards?: number | null
  winner?: boolean | null
}

export interface MatchSummary {
  id: string
  competition: CompetitionRef
  round?: string | null
  /** Anstoß als ISO-Zeitpunkt in UTC. */
  kickoff: string
  phase: MatchPhase
  minute: number | null
  addedTime: number | null
  /** Kurzer Statustext der Quelle, z. B. „HZ“, „n. V.“, „Verlegt“. */
  statusText: string | null
  home: MatchSide
  away: MatchSide
  venue?: string | null
  decidedBy?: 'regular' | 'extra_time' | 'penalties' | null
  provenance: Provenance
}

export type MatchEventType =
  | 'goal'
  | 'own_goal'
  | 'penalty_goal'
  | 'penalty_missed'
  | 'yellow'
  | 'second_yellow'
  | 'red'
  | 'substitution'
  | 'var'
  | 'period'

export interface MatchEvent {
  id: string
  minute: number | null
  addedTime: number | null
  type: MatchEventType
  side: 'home' | 'away' | null
  player?: string | null
  /** Vorlagengeber bzw. ausgewechselter Spieler. */
  playerRelated?: string | null
  text?: string | null
  scoreAfter?: { home: number; away: number } | null
}

export interface TeamStats {
  possession?: number | null
  shots?: number | null
  shotsOnTarget?: number | null
  corners?: number | null
  fouls?: number | null
  offsides?: number | null
  yellowCards?: number | null
  redCards?: number | null
  saves?: number | null
  passes?: number | null
  passAccuracy?: number | null
  bigChances?: number | null
  xg?: number | null
}

export interface MatchStats {
  home: TeamStats
  away: TeamStats
}

export interface LineupPlayer {
  name: string
  number?: string | null
  position?: string | null
  starter: boolean
  subbedInMinute?: number | null
  subbedOutMinute?: number | null
}

export interface Lineup {
  formation?: string | null
  coach?: string | null
  /** true = von der Quelle als offizielle Aufstellung gemeldet. */
  confirmed: boolean
  players: LineupPlayer[]
}

export interface Lineups {
  home: Lineup
  away: Lineup
}

export interface Absence {
  side: 'home' | 'away'
  player: string
  kind: 'injury' | 'suspension' | 'other'
  detail?: string | null
  confirmation: 'official' | 'reported'
}

export interface FormMatch {
  matchId: string
  date: string
  competition: string
  opponent: TeamRef
  venue: 'home' | 'away'
  goalsFor: number
  goalsAgainst: number
  result: 'W' | 'D' | 'L'
}

export interface HeadToHeadMatch {
  matchId: string
  date: string
  competition: string
  home: TeamRef
  away: TeamRef
  homeScore: number
  awayScore: number
}

export interface StandingRow {
  rank: number
  team: TeamRef
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  points: number
  group?: string | null
}

// ───────────────────────────── Quoten ─────────────────────────────

/** Märkte: 1X2, Doppelte Chance, Draw No Bet, Über/Unter, Beide treffen, Asian Handicap. */
export type MarketKey = '1x2' | 'dc' | 'dnb' | 'ou' | 'btts' | 'ah'

export const MARKET_LABEL: Record<MarketKey, string> = {
  '1x2': '1X2',
  dc: 'Doppelte Chance',
  dnb: 'Draw No Bet',
  ou: 'Über/Unter',
  btts: 'Beide Teams treffen',
  ah: 'Handicap',
}

export interface OddsQuote {
  matchId: string
  provider: string
  bookmaker: string
  market: MarketKey
  /** '1x2': home|draw|away · 'dc': 1x|12|x2 · 'dnb'/'ah': home|away · 'ou': over|under · 'btts': yes|no */
  selection: string
  line: number | null
  price: number
  capturedAt: string
  isManual: boolean
}

// ───────────────────────────── Nachrichten ─────────────────────────────

export type NewsCategory =
  | 'verletzung'
  | 'sperre'
  | 'aufstellung'
  | 'transfer'
  | 'trainer'
  | 'mannschaft'
  | 'spielbericht'
  | 'pressekonferenz'
  | 'wettbewerb'
  | 'allgemein'

export const NEWS_CATEGORY_LABEL: Record<NewsCategory, string> = {
  verletzung: 'Verletzungen',
  sperre: 'Sperren',
  aufstellung: 'Aufstellungen',
  transfer: 'Transfers',
  trainer: 'Trainerwechsel',
  mannschaft: 'Mannschaft',
  spielbericht: 'Spielberichte',
  pressekonferenz: 'Pressekonferenzen',
  wettbewerb: 'Wettbewerbe',
  allgemein: 'Allgemein',
}

export interface NewsItem {
  id: string
  source: string
  title: string
  summary: string | null
  url: string
  imageUrl: string | null
  lang: string
  category: NewsCategory
  publishedAt: string | null
  fetchedAt: string
  teamIds: string[]
  /** official = Vereins-/Verbandsmeldung · reported = Medienbericht · rumour = Gerücht/unbestätigt */
  confirmation: 'official' | 'reported' | 'rumour'
  /** Weitere Quellen, die dasselbe melden. */
  alsoReportedBy?: string[]
}

// ───────────────────────────── Nutzer ─────────────────────────────

export type UserRole = 'admin' | 'member'

export interface SessionUser {
  id: string
  username: string
  displayName: string
  role: UserRole
  avatarColor: string
  avatarImage: string | null
}
