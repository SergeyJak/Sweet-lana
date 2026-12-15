import type { DatabaseSync } from 'node:sqlite'
import { withAdminDb } from '@/lib/admin-db'
import { defaultDeviceCopy, validateDeviceCopy, type DeviceCopy, type DeviceCopyVersion } from '@/lib/device-copy'
import type { DeviceSlug } from '@/content/devices'
import type { Locale } from '@/lib/i18n'

function getRow(db: DatabaseSync, slug: DeviceSlug, locale: Locale): DeviceCopyVersion | null {
  const table = db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'device_copy'").get()
  if (!table) return null
  const row = db.prepare('SELECT copy_json, revision FROM device_copy WHERE slug = ? AND locale = ?').get(slug, locale)
  if (!row) return null
  const copy = validateDeviceCopy(slug, JSON.parse(String(row.copy_json)))
  if (!copy) throw new Error('Stored device copy is invalid')
  return { copy, revision: Number(row.revision) }
}

export function getDeviceCopy(slug: DeviceSlug, locale: Locale): DeviceCopyVersion {
  return withAdminDb(db => getRow(db, slug, locale)) ?? { copy: defaultDeviceCopy(slug, locale), revision: 0 }
}

export function getPublicDeviceCopy(slug: DeviceSlug, locale: Locale): DeviceCopy {
  try {
    return getDeviceCopy(slug, locale).copy
  } catch {
    return defaultDeviceCopy(slug, locale)
  }
}

export function saveDeviceCopy(slug: DeviceSlug, locale: Locale, copy: DeviceCopy, revision: number): DeviceCopyVersion | null {
  return withAdminDb(db => {
    db.exec(`CREATE TABLE IF NOT EXISTS device_copy (
      slug TEXT NOT NULL, locale TEXT NOT NULL, copy_json TEXT NOT NULL,
      revision INTEGER NOT NULL, PRIMARY KEY (slug, locale)
    )`)
    db.exec('BEGIN IMMEDIATE')
    try {
      const current = getRow(db, slug, locale)
      if ((current?.revision ?? 0) !== revision) {
        db.exec('ROLLBACK')
        return null
      }
      const next = revision + 1
      db.prepare(`INSERT INTO device_copy (slug, locale, copy_json, revision) VALUES (?, ?, ?, ?)
        ON CONFLICT(slug, locale) DO UPDATE SET copy_json=excluded.copy_json, revision=excluded.revision
      `).run(slug, locale, JSON.stringify(copy), next)
      db.exec('COMMIT')
      return { copy, revision: next }
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  })
}
