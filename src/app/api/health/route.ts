import { NextResponse } from 'next/server'

/** Öffentlicher Lebenszeichen-Endpunkt ohne interne Details. */
export function GET() {
  return NextResponse.json({ ok: true, service: 'valuebet-pro' }, { headers: { 'cache-control': 'no-store' } })
}
