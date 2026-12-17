'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Search, WifiOff } from 'lucide-react'
import { Avatar } from '@/ui/Avatar'
import { LogoMark, Logo } from '@/ui/Logo'
import { cn } from '@/ui/cn'
import { PAGE_TITLES, PRIMARY_NAV, SECONDARY_NAV, activePrimary, isActive } from './nav'
import { useUser } from './Providers'
import { CommandPalette } from './CommandPalette'

function useOnline(): boolean {
  const [online, setOnline] = useState(true)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

function pageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname]!
  if (pathname.startsWith('/spiel/')) return 'Match Center'
  const parent = Object.keys(PAGE_TITLES)
    .filter((p) => p !== '/' && pathname.startsWith(`${p}/`))
    .sort((a, b) => b.length - a.length)[0]
  return parent ? PAGE_TITLES[parent]! : 'ValueBet Pro'
}

export function AppShell({ children, demo = false }: { children: ReactNode; demo?: boolean }) {
  const pathname = usePathname() ?? '/'
  const user = useUser()
  const online = useOnline()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const current = activePrimary(pathname)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      } else if (e.key === '/' && !/^(input|textarea|select)$/i.test((e.target as HTMLElement)?.tagName ?? '') && !(e.target as HTMLElement)?.isContentEditable) {
        e.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="min-h-dvh lg:pl-[var(--rail-w)]">
      <a
        href="#inhalt"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-sm focus:bg-primary focus:px-3 focus:py-2 focus:font-semibold focus:text-primary-ink"
      >
        Zum Inhalt springen
      </a>

      {/* ── Desktop: Seitenleiste ───────────────────────────────────────── */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--rail-w)] flex-col border-r border-line bg-sunken lg:flex">
        <Link href="/" className="flex h-16 items-center px-5" aria-label="ValueBet Pro – Home">
          <Logo size={30} />
        </Link>

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="mx-3 mb-3 flex h-10 items-center gap-2.5 rounded-sm border border-line bg-surface px-3 text-sm text-muted transition-colors hover:border-line-strong hover:text-ink"
        >
          <Search className="size-4" aria-hidden />
          <span className="flex-1 text-left">Suchen</span>
          <kbd className="rounded-xs border border-line-strong px-1.5 text-[0.6875rem] font-semibold text-faint">⌘K</kbd>
        </button>

        <nav aria-label="Hauptnavigation" className="flex-1 overflow-y-auto px-3 pb-4">
          <ul className="flex flex-col gap-0.5">
            {PRIMARY_NAV.map((item) => (
              <RailLink key={item.href} item={item} active={item.href === current && (item.href !== '/ich' || pathname === '/ich')} />
            ))}
          </ul>
          <div className="my-3 border-t border-line" />
          <ul className="flex flex-col gap-0.5">
            {SECONDARY_NAV.map((item) => (
              <RailLink key={item.href} item={item} active={isActive(item, pathname)} />
            ))}
          </ul>
        </nav>

        <div className="border-t border-line p-3">
          <Link href="/ich" className="flex items-center gap-3 rounded-sm p-2 transition-colors hover:bg-surface">
            <Avatar name={user.displayName} color={user.avatarColor} image={user.avatarImage} size={36} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink">{user.displayName}</span>
              <span className="block truncate text-xs text-muted">{user.role === 'admin' ? 'Administrator' : 'Mitglied'}</span>
            </span>
          </Link>
          <p className="mt-2 px-2 text-[0.6875rem] font-semibold text-faint">18+ | Keine Wettberatung</p>
        </div>
      </aside>

      {/* ── Mobil: Kopfzeile ───────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md lg:hidden"
        style={{ paddingTop: 'var(--safe-t)' }}
      >
        <div className="flex h-[var(--top-h)] items-center gap-3 px-4">
          <Link href="/" aria-label="Home" className="shrink-0">
            <LogoMark size={30} />
          </Link>
          <p className="min-w-0 flex-1 truncate text-[1.0625rem] font-semibold text-ink">{pageTitle(pathname)}</p>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Suchen"
            className="tap -mr-1 inline-flex items-center justify-center rounded-sm text-muted hover:text-ink"
          >
            <Search className="size-[1.35rem]" aria-hidden />
          </button>
          <Link href="/ich" aria-label={`Mein Bereich – ${user.displayName}`} className="shrink-0">
            <Avatar name={user.displayName} color={user.avatarColor} image={user.avatarImage} size={32} />
          </Link>
        </div>
      </header>

      {(demo || !online) && (
        <div
          role="status"
          className={cn(
            'flex items-center justify-center gap-2 px-4 py-1.5 text-center text-xs font-semibold',
            !online ? 'bg-warn-dim text-warn' : 'bg-secondary-dim text-secondary-soft',
          )}
        >
          {!online ? (
            <>
              <WifiOff className="size-3.5" aria-hidden />
              Keine Verbindung – angezeigte Daten können veraltet sein.
            </>
          ) : (
            'Entwicklungsmodus mit Demodaten. Keine echten Spiele, Quoten oder Nachrichten.'
          )}
        </div>
      )}

      <main id="inhalt" className="mx-auto w-full max-w-[1480px] px-4 pb-nav pt-4 sm:px-6 lg:px-8 lg:pb-12 lg:pt-6">
        {children}
      </main>

      {/* ── Mobil: Leiste unten ────────────────────────────────────────── */}
      <nav
        aria-label="Hauptnavigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-sunken/92 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'var(--safe-b)' }}
      >
        <ul className="mx-auto grid h-[var(--nav-h)] max-w-xl grid-cols-5">
          {PRIMARY_NAV.map((item) => {
            const active = item.href === current
            const Icon = item.icon
            return (
              <li key={item.href} className="contents">
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold transition-colors',
                    active ? 'text-ink' : 'text-faint',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'absolute top-0 h-0.5 w-8 rounded-full bg-primary transition-opacity duration-200',
                      active ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                  <Icon className={cn('size-[1.375rem]', active && 'text-primary')} strokeWidth={active ? 2.2 : 1.9} aria-hidden />
                  <span className="max-w-full truncate px-0.5 leading-none">{item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  )
}

function RailLink({ item, active }: { item: (typeof PRIMARY_NAV)[number]; active: boolean }) {
  const Icon = item.icon
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'relative flex h-10 items-center gap-3 rounded-sm px-3 text-[0.9375rem] font-semibold transition-colors',
          active ? 'bg-surface text-ink' : 'text-muted hover:bg-surface/60 hover:text-ink',
        )}
      >
        {active && <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary" />}
        <Icon className={cn('size-[1.125rem]', active && 'text-primary')} aria-hidden />
        {item.label}
      </Link>
    </li>
  )
}
