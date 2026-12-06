import { DatabaseSync } from 'node:sqlite'
import { statSync } from 'node:fs'
import { join } from 'node:path'

export function adminDataDir() { return process.env.ADMIN_DATA_DIR || process.env.REVIEWS_DATA_DIR }
export function withAdminDb<T>(run: (db: DatabaseSync) => T): T {
  const dir = adminDataDir()
  if (!dir || !statSync(dir).isDirectory()) throw new Error('Persistent admin storage is not available')
  const db = new DatabaseSync(join(dir, 'admin.sqlite'))
  try {
    db.exec('PRAGMA busy_timeout=5000')
    return run(db)
  } finally { db.close() }
}
