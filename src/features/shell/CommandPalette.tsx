'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Command } from 'cmdk'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays, Search, Shield, Trophy } from 'lucide-react'
import { api } from '@/lib/api'
import { formatDateShort, formatTime } from '@/lib/time'
import { PRIMARY_NAV, SECONDARY_NAV } from './nav'

/** Antwort von GET /api/v1/search (siehe src/lib/dto/sports.ts). Hier bewusst locker typisiert. */
interface SearchResult {
  teams?: { id: string; name: string }[]
  competitions?: { id: string; name: string }[]
  matches?: { id: string; label: string; kickoff: string; competition?: string }[]
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

/** Schnellsuche (⌘K oder „/“): Bereiche der App, Vereine, Wettbewerbe und Begegnungen. */
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const q = useDebounced(query.trim(), 220)

  const search = useQuery({
    queryKey: ['search', q],
    queryFn: () => api<SearchResult>(`/api/v1/search?q=${encodeURIComponent(q)}`),
    enabled: open && q.length >= 2,
    staleTime: 60_000,
    retry: false,
  })

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  const go = (href: string) => {
    onOpenChange(false)
    router.push(href)
  }

  const group = '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-faint'
  const item =
    'flex min-h-11 cursor-pointer items-center gap-3 rounded-sm px-3 text-[0.9375rem] text-ink data-[selected=true]:bg-raised'

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Schnellsuche"
      shouldFilter={q.length < 2}
      overlayClassName="fixed inset-0 z-50 bg-black/65"
      contentClassName="fixed inset-x-3 top-[max(4.5rem,12dvh)] z-50 mx-auto max-w-xl overflow-hidden rounded-md border border-line-strong bg-surface shadow-2xl shadow-black/60 outline-none"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search className="size-5 shrink-0 text-muted" aria-hidden />
        <Command.Input
          value={query}
          onValueChange={setQuery}
          placeholder="Verein, Wettbewerb, Begegnung oder Bereich"
          className="h-14 w-full bg-transparent text-ink placeholder:text-faint focus:outline-none"
        />
      </div>
      <Command.List className="max-h-[60dvh] overflow-y-auto overscroll-contain p-1.5">
        <Command.Empty className="px-3 py-8 text-center text-sm text-muted">
          {search.isFetching ? 'Suche läuft …' : search.isError ? 'Die Suche ist gerade nicht erreichbar.' : `Nichts gefunden für „${query}“.`}
        </Command.Empty>

        {q.length >= 2 && (search.data?.matches?.length ?? 0) > 0 && (
          <Command.Group heading="Begegnungen" className={group}>
            {search.data!.matches!.map((m) => (
              <Command.Item key={m.id} value={`match-${m.id}`} onSelect={() => go(`/spiel/${encodeURIComponent(m.id)}`)} className={item}>
                <CalendarDays className="size-4 shrink-0 text-muted" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{m.label}</span>
                <span className="num shrink-0 text-xs text-muted">
                  {formatDateShort(m.kickoff)}, {formatTime(m.kickoff)}
                </span>
              </Command.Item>
            ))}
          </Command.Group>
        )}
        {q.length >= 2 && (search.data?.teams?.length ?? 0) > 0 && (
          <Command.Group heading="Vereine" className={group}>
            {search.data!.teams!.map((t) => (
              <Command.Item key={t.id} value={`team-${t.id}`} onSelect={() => go(`/spiele?team=${encodeURIComponent(t.id)}`)} className={item}>
                <Shield className="size-4 shrink-0 text-muted" aria-hidden />
                <span className="truncate">{t.name}</span>
              </Command.Item>
            ))}
          </Command.Group>
        )}
        {q.length >= 2 && (search.data?.competitions?.length ?? 0) > 0 && (
          <Command.Group heading="Wettbewerbe" className={group}>
            {search.data!.competitions!.map((c) => (
              <Command.Item key={c.id} value={`comp-${c.id}`} onSelect={() => go(`/spiele?wettbewerb=${encodeURIComponent(c.id)}`)} className={item}>
                <Trophy className="size-4 shrink-0 text-muted" aria-hidden />
                <span className="truncate">{c.name}</span>
              </Command.Item>
            ))}
          </Command.Group>
        )}

        {q.length < 2 && (
          <Command.Group heading="Bereiche" className={group}>
            {[...PRIMARY_NAV, ...SECONDARY_NAV].map((n) => {
              const Icon = n.icon
              return (
                <Command.Item key={n.href} value={n.label} onSelect={() => go(n.href)} className={item}>
                  <Icon className="size-4 shrink-0 text-muted" aria-hidden />
                  {n.label}
                </Command.Item>
              )
            })}
          </Command.Group>
        )}
      </Command.List>
    </Command.Dialog>
  )
}
