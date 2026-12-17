import {
  Activity,
  CalendarDays,
  House,
  Newspaper,
  NotebookPen,
  ScanSearch,
  Settings,
  Sparkles,
  Star,
  UserRound,
  Users,
  Wallet,
  ChartNoAxesColumn,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  /** Pfad-Präfixe, bei denen der Eintrag als aktiv gilt. */
  match: string[]
}

/** Die fünf Hauptbereiche (mobile Leiste unten, Desktop-Leiste oben in der Seitennavigation). */
export const PRIMARY_NAV: NavItem[] = [
  { href: '/', label: 'Home', icon: House, match: ['/'] },
  { href: '/spiele', label: 'Spiele', icon: CalendarDays, match: ['/spiele', '/spiel/'] },
  { href: '/ai', label: 'Value AI', icon: Sparkles, match: ['/ai'] },
  { href: '/scanner', label: 'Scanner', icon: ScanSearch, match: ['/scanner'] },
  { href: '/ich', label: 'Mein Bereich', icon: UserRound, match: ['/ich', '/news', '/team', '/einstellungen', '/system'] },
]

/** Weitere Bereiche: auf dem Smartphone über „Mein Bereich“, am Desktop direkt in der Seitenleiste. */
export const SECONDARY_NAV: NavItem[] = [
  { href: '/news', label: 'News', icon: Newspaper, match: ['/news'] },
  { href: '/ich/favoriten', label: 'Favoriten', icon: Star, match: ['/ich/favoriten'] },
  { href: '/ich/tagebuch', label: 'Wetttagebuch', icon: NotebookPen, match: ['/ich/tagebuch'] },
  { href: '/ich/bankroll', label: 'Bankroll', icon: Wallet, match: ['/ich/bankroll'] },
  { href: '/ich/statistik', label: 'Statistik', icon: ChartNoAxesColumn, match: ['/ich/statistik'] },
  { href: '/team', label: 'Team', icon: Users, match: ['/team'] },
  { href: '/einstellungen', label: 'Einstellungen', icon: Settings, match: ['/einstellungen'] },
  { href: '/system', label: 'Systemstatus', icon: Activity, match: ['/system'] },
]

export function isActive(item: NavItem, pathname: string): boolean {
  if (item.href === '/') return pathname === '/'
  return item.match.some((m) => pathname === m || pathname.startsWith(m.endsWith('/') ? m : `${m}/`) || pathname === m.replace(/\/$/, ''))
}

/** Für die mobile Leiste: Unterseiten von „Mein Bereich“ zählen zum fünften Eintrag, nicht zu den sekundären. */
export function activePrimary(pathname: string): string {
  const hit = [...PRIMARY_NAV].reverse().find((item) => isActive(item, pathname))
  return hit?.href ?? '/'
}

export const PAGE_TITLES: Record<string, string> = {
  '/': 'Home',
  '/spiele': 'Spiele',
  '/ai': 'Value AI',
  '/scanner': 'Value Scanner',
  '/ich': 'Mein Bereich',
  '/ich/favoriten': 'Favoriten',
  '/ich/tagebuch': 'Wetttagebuch',
  '/ich/bankroll': 'Bankroll',
  '/ich/statistik': 'Statistik',
  '/news': 'News',
  '/team': 'Team',
  '/einstellungen': 'Einstellungen',
  '/system': 'Systemstatus',
}
