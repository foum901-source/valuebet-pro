'use client'

import { useState, type FormEvent } from 'react'
import { ApiError, api } from '@/lib/api'
import { Button } from '@/ui/Button'
import { Field, Input, PasswordInput } from '@/ui/Field'

export function SetupForm() {
  const [form, setForm] = useState({ setupToken: '', username: '', displayName: '', password: '', repeat: '' })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (form.password !== form.repeat) {
      setError('Die beiden Passwörter stimmen nicht überein.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api('/api/auth/setup', {
        method: 'POST',
        json: { setupToken: form.setupToken, username: form.username.trim(), displayName: form.displayName.trim() || form.username.trim(), password: form.password },
      })
      window.location.assign('/')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Die Einrichtung ist fehlgeschlagen.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold text-ink">Ersteinrichtung</h1>
        <p className="mt-1 text-sm text-muted">Lege das Administrator-Konto an. Die drei weiteren Konten lädst du danach in der App ein.</p>
      </div>
      <Field label="Einrichtungs-Code" hint="Der Wert der Variable SETUP_TOKEN aus Vercel.">
        {(p) => <PasswordInput {...p} autoComplete="off" value={form.setupToken} onChange={set('setupToken')} required />}
      </Field>
      <Field label="Benutzername" hint="3 bis 32 Zeichen, zum Anmelden.">
        {(p) => <Input {...p} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.username} onChange={set('username')} required />}
      </Field>
      <Field label="Anzeigename" hint="So begrüßt dich die App.">
        {(p) => <Input {...p} autoComplete="name" value={form.displayName} onChange={set('displayName')} />}
      </Field>
      <Field label="Passwort" hint="Mindestens 12 Zeichen. Ein Satz aus mehreren Wörtern ist stark und gut zu merken.">
        {(p) => <PasswordInput {...p} autoComplete="new-password" value={form.password} onChange={set('password')} required />}
      </Field>
      <Field label="Passwort wiederholen" error={error}>
        {(p) => <PasswordInput {...p} autoComplete="new-password" value={form.repeat} onChange={set('repeat')} required />}
      </Field>
      <Button type="submit" variant="primary" size="lg" block busy={busy} className="mt-1">
        Konto anlegen
      </Button>
    </form>
  )
}
