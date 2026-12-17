'use client'

import { useState, type FormEvent } from 'react'
import { ApiError, api } from '@/lib/api'
import { Button } from '@/ui/Button'
import { Field, Input, PasswordInput } from '@/ui/Field'

/** Nur interne Pfade als Rücksprungziel zulassen (kein offener Redirect). */
function safeNext(next: string | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/'
  return next
}

export function LoginForm({ next }: { next?: string }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!username.trim() || !password) {
      setError('Bitte Benutzername und Passwort eingeben.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api('/api/auth/login', { method: 'POST', json: { username: username.trim(), password } })
      // Vollständiger Seitenwechsel, damit das neue Sitzungs-Cookie überall gilt.
      window.location.assign(safeNext(next))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Die Anmeldung ist fehlgeschlagen.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold text-ink">Anmelden</h1>
      <Field label="Benutzername">
        {(p) => (
          <Input
            {...p}
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        )}
      </Field>
      <Field label="Passwort" error={error}>
        {(p) => <PasswordInput {...p} name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />}
      </Field>
      <Button type="submit" variant="primary" size="lg" block busy={busy} className="mt-1">
        Anmelden
      </Button>
      <p className="text-center text-sm text-muted">Passwort vergessen? Der Administrator kann dir einen neuen Link schicken.</p>
    </form>
  )
}
