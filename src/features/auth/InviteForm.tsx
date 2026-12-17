'use client'

import { useState, type FormEvent } from 'react'
import { ApiError, api } from '@/lib/api'
import { Button } from '@/ui/Button'
import { Field, PasswordInput } from '@/ui/Field'

export function InviteForm({ token, username, displayName, purpose }: { token: string; username: string; displayName: string; purpose: 'invite' | 'reset' }) {
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (password !== repeat) {
      setError('Die beiden Passwörter stimmen nicht überein.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api('/api/auth/invite', { method: 'POST', json: { token, password } })
      window.location.assign('/')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Das Passwort konnte nicht gespeichert werden.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold text-ink">{purpose === 'reset' ? 'Neues Passwort festlegen' : `Willkommen, ${displayName}`}</h1>
        <p className="mt-1 text-sm text-muted">
          Dein Benutzername ist <strong className="text-ink">{username}</strong>. Lege jetzt dein Passwort fest – niemand außer dir kennt es.
        </p>
      </div>
      {/* Verstecktes Feld, damit Passwort-Manager den Benutzernamen zuordnen. */}
      <input type="text" name="username" autoComplete="username" value={username} readOnly hidden />
      <Field label="Passwort" hint="Mindestens 12 Zeichen. Ein Satz aus mehreren Wörtern ist stark und gut zu merken.">
        {(p) => <PasswordInput {...p} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />}
      </Field>
      <Field label="Passwort wiederholen" error={error}>
        {(p) => <PasswordInput {...p} autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} required />}
      </Field>
      <Button type="submit" variant="primary" size="lg" block busy={busy} className="mt-1">
        Passwort speichern und anmelden
      </Button>
    </form>
  )
}
