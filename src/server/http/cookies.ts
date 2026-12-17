import 'server-only'
import type { NextRequest, NextResponse } from 'next/server'
import { clearedSessionCookie, sessionCookie } from '../auth/session'
import { isSecureRequest } from './route'

export function setSessionCookie(req: NextRequest, res: NextResponse, token: string, expiresAt: Date): NextResponse {
  res.cookies.set(sessionCookie(token, expiresAt, isSecureRequest(req)))
  return res
}

export function clearSessionCookie(req: NextRequest, res: NextResponse): NextResponse {
  // Beide Namen löschen, falls zwischen http (lokal) und https gewechselt wurde.
  res.cookies.set(clearedSessionCookie(true))
  res.cookies.set(clearedSessionCookie(false))
  void req
  return res
}
