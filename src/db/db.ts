import { PGlite } from '@electric-sql/pglite'
import type { QueryResult } from '../types'

let db: PGlite | null = null

export function getDb(): PGlite {
  if (!db) db = new PGlite()          // singleton: poori app mein ek hi instance
  return db
}

export async function runSql(sql: string): Promise<QueryResult> {
  try {
    const results = await getDb().exec(sql)   // multi-statement support
    const last = results.at(-1)               // result aakhri statement ka dikhayenge
    return {
      ok: true,
      columns: last?.fields.map(f => f.name) ?? [],
      rows: (last?.rows ?? []) as Record<string, unknown>[],
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function resetDb() {
  await db?.close()
  db = null
}