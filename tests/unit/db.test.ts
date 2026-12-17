import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createPgliteDb } from '@/server/db/pglite'
import { listMigrations } from '@db/migrate.mjs'

let db: Awaited<ReturnType<typeof createPgliteDb>>

beforeAll(async () => {
  db = await createPgliteDb()
})
afterAll(async () => {
  await db.close()
})

describe('Datenbankmigrationen', () => {
  it('wendet alle Migrationen an und protokolliert sie', async () => {
    const files = await listMigrations()
    const rows = await db.query<{ name: string }>('select name from vbp.schema_migrations order by name')
    expect(rows.map((r) => r.name)).toEqual(files.map((f) => f.name))
  })

  it('aktiviert Row Level Security auf jeder Tabelle im Schema vbp', async () => {
    const rows = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select c.relname, c.relrowsecurity
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'vbp' and c.relkind = 'r' and c.relname <> 'schema_migrations'`,
    )
    expect(rows.length).toBeGreaterThan(25)
    expect(rows.filter((r) => !r.relrowsecurity).map((r) => r.relname)).toEqual([])
  })

  it('liefert bigint als number und Zeitstempel als ISO-String', async () => {
    const row = await db.one<{ cents: number; odds: number; at: string }>(
      `select 123456789012::bigint as cents, 2.10::numeric(9,3) as odds, '2026-12-17 20:00:00+01'::timestamptz as at`,
    )
    expect(row).toEqual({ cents: 123456789012, odds: 2.1, at: '2026-12-17T19:00:00.000Z' })
  })

  it('rollt eine Transaktion bei einem Fehler vollständig zurück', async () => {
    await expect(
      db.tx(async (tx) => {
        await tx.query(`insert into vbp.app_settings (key, value) values ('tx-test', '1'::jsonb)`)
        throw new Error('Abbruch')
      }),
    ).rejects.toThrow('Abbruch')
    expect(await db.one(`select 1 from vbp.app_settings where key = 'tx-test'`)).toBeNull()
  })
})

describe('Prognose-Protokoll', () => {
  it('ist unveränderlich – nur das Ergebnis darf einmal nachgetragen werden', async () => {
    await db.query(`insert into vbp.model_versions (id, description) values ('test-1', 'Testmodell')`)
    const p = await db.one<{ id: string }>(
      `insert into vbp.predictions (match_id, model_version, kickoff, competition_id, inputs, inputs_hash, probabilities)
       values ('m1', 'test-1', now(), 'ger.1', '{}'::jsonb, 'h1', $1::jsonb) returning id`,
      [JSON.stringify({ home: 0.5, draw: 0.25, away: 0.25 })],
    )
    expect(p?.id).toBeTruthy()

    await expect(
      db.query(`update vbp.predictions set probabilities = '{"home":0.9}'::jsonb where id = $1`, [p!.id]),
    ).rejects.toThrow(/unveränderlich/)

    await db.query(`update vbp.predictions set outcome = $2::jsonb, settled_at = now() where id = $1`, [
      p!.id,
      JSON.stringify({ home: 2, away: 1 }),
    ])

    await expect(
      db.query(`update vbp.predictions set outcome = '{"home":0,"away":0}'::jsonb where id = $1`, [p!.id]),
    ).rejects.toThrow(/unveränderlich/)

    await expect(db.query(`delete from vbp.predictions where id = $1`, [p!.id])).rejects.toThrow(/nicht gelöscht/)
  })

  it('verhindert doppelte Prognosen für dieselben Eingaben', async () => {
    const insert = () =>
      db.query(
        `insert into vbp.predictions (match_id, model_version, kickoff, competition_id, inputs, inputs_hash, probabilities)
         values ('m2', 'test-1', now(), 'ger.1', '{}'::jsonb, 'same', '{}'::jsonb)`,
      )
    await insert()
    await expect(insert()).rejects.toThrow()
  })
})

describe('Geldbeträge und Wettstatus', () => {
  it('lehnt ungültige Einsätze, Quoten und Status ab', async () => {
    const u = await db.one<{ id: string }>(
      `insert into vbp.users (username, username_lower, display_name) values ('Tester', 'tester', 'Tester') returning id`,
    )
    const bad = (sql: string) => expect(db.query(sql, [u!.id])).rejects.toThrow()
    await bad(`insert into vbp.bets (user_id, stake_cents, total_odds) values ($1, 0, 2.0)`)
    await bad(`insert into vbp.bets (user_id, stake_cents, total_odds) values ($1, 1000, 1.0)`)
    await bad(`insert into vbp.bets (user_id, stake_cents, total_odds, status) values ($1, 1000, 2.0, 'gewonnen')`)
    const ok = await db.one<{ stake_cents: number; total_odds: number }>(
      `insert into vbp.bets (user_id, stake_cents, total_odds) values ($1, 2000, 2.10) returning stake_cents, total_odds`,
      [u!.id],
    )
    expect(ok).toEqual({ stake_cents: 2000, total_odds: 2.1 })
  })
})
