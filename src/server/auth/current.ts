import 'server-only'
import { cookies } from 'next/headers'
import { getDb } from '../db'
import { DbNotConfiguredError } from '../db/types'
import { COOKIE_DEV, COOKIE_SECURE, validateSessionToken, type ActiveSession } from './session'

/** Aktuelle Sitzung in Server-Komponenten (liest das Cookie der laufenden Anfrage). */
export async function getCurrentSession(): Promise<ActiveSession | null> {
  const store = await cookies()
  const token = store.get(COOKIE_SECURE)?.value ?? store.get(COOKIE_DEV)?.value
  if (!token) return null
  try {
    return await validateSessionToken(await getDb(), token)
  } catch (err) {
    if (err instanceof DbNotConfiguredError) return null
    throw err
  }
}
