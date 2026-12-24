import { createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import { statSync } from 'node:fs'
import { isAdminEnabled } from '@/lib/features'
import { GOOGLE_REVIEW_EXCERPTS, type GoogleReviewExcerpt } from '@/content/site'
import type { ReviewInput, PublicReview, ModerationReview, ReviewSource } from '@/lib/review-input'

type ReviewRow = PublicReview & { status: 'pending' | 'published' | 'rejected' }
export function reviewsEnabled() {
  return process.env.ENABLE_CLIENT_REVIEWS === 'true' && Boolean(process.env.REVIEWS_DATA_DIR)
}
export function reviewSubmissionEnabled() {
  return reviewsEnabled() && isAdminEnabled() && Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD)
}
function withDb<T>(run: (database: DatabaseSync) => T): T {
  const dir = process.env.REVIEWS_DATA_DIR
  if (!dir || !statSync(dir).isDirectory()) throw new Error('Review storage not mounted')
  const database = new DatabaseSync(join(dir, 'reviews.sqlite'))
  try {
    database.exec(`
      PRAGMA busy_timeout = 5000;
      PRAGMA secure_delete = ON;
      CREATE TABLE IF NOT EXISTS client_reviews (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, text TEXT NOT NULL,
        rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
        locale TEXT NOT NULL CHECK(locale IN ('lv','ru','en')),
        status TEXT NOT NULL CHECK(status IN ('pending','published','rejected')),
        created_at INTEGER NOT NULL, rejected_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS client_reviews_status_created ON client_reviews(status, created_at);
      CREATE TABLE IF NOT EXISTS review_submission_quota (hour INTEGER PRIMARY KEY, count INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS google_review_excerpts (
        name TEXT PRIMARY KEY, lang TEXT NOT NULL, quote TEXT NOT NULL, rating INTEGER NOT NULL, position INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS hidden_google_reviews (name TEXT PRIMARY KEY);
    `)
    if (!hasRejectionDate(database)) {
      database.exec('BEGIN IMMEDIATE')
      try {
        // Another process may have upgraded the database while we waited.
        if (!hasRejectionDate(database)) database.exec('ALTER TABLE client_reviews ADD COLUMN rejected_at INTEGER')
        database.exec('COMMIT')
      } catch (error) {
        database.exec('ROLLBACK')
        throw error
      }
    }
    return run(database)
  } finally { database.close() }
}
function hasRejectionDate(database: DatabaseSync) {
  return database.prepare("SELECT 1 FROM pragma_table_info('client_reviews') WHERE name='rejected_at'").get()
}

const recoveryPeriod = 30 * 24 * 60 * 60 * 1000

export function cleanupRejectedReviews(now = Date.now()) {
  if (!process.env.REVIEWS_DATA_DIR) return
  withDb(database => {
    // Older versions only recorded submission time. Give those reviews a full recovery period.
    database.prepare("UPDATE client_reviews SET rejected_at=? WHERE status='rejected' AND rejected_at IS NULL").run(now)
    database.prepare("DELETE FROM client_reviews WHERE status='rejected' AND rejected_at<=?").run(now - recoveryPeriod)
  })
}

function seedGoogle(database: DatabaseSync) {
  database.exec('BEGIN IMMEDIATE')
  try {
    const insert = database.prepare('INSERT INTO google_review_excerpts (name, lang, quote, rating, position) VALUES (?, ?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET lang=excluded.lang, quote=excluded.quote, rating=excluded.rating, position=excluded.position')
    GOOGLE_REVIEW_EXCERPTS.forEach((r, i) => insert.run(r.name, r.lang, r.quote, r.rating, i))
    database.exec('COMMIT')
  } catch (e) { database.exec('ROLLBACK'); throw e }
}
function googleRows(database: DatabaseSync) {
  return (database.prepare('SELECT g.name, g.lang, g.quote, g.rating, CASE WHEN h.name IS NULL THEN 0 ELSE 1 END AS hidden FROM google_review_excerpts g LEFT JOIN hidden_google_reviews h ON g.name=h.name ORDER BY g.position').all() as unknown as (GoogleReviewExcerpt & { hidden: number })[]).map(row => ({ ...row, originalLang: GOOGLE_REVIEW_EXCERPTS.find(seed => seed.name === row.name)?.originalLang }))
}
function googleId(name: string) {
  return createHash('sha256').update('google:'+name).digest('hex')
}
export function googleReviews(): GoogleReviewExcerpt[] {
  return withDb(database => {
    seedGoogle(database)
    return googleRows(database).filter(r => !r.hidden).map(({hidden: _hidden, ...row}) => row)
  })
}
export async function publishedReviews(): Promise<PublicReview[]> {
  return withDb(database => database.prepare("SELECT id, name, text, rating, locale FROM client_reviews WHERE status='published' ORDER BY created_at DESC LIMIT 100").all() as unknown as PublicReview[])
}
export async function moderationReviews(): Promise<ModerationReview[]> {
  return withDb(database => {
    seedGoogle(database)
    const native = database.prepare("SELECT id, name, text, rating, locale, status FROM client_reviews ORDER BY (status='pending') DESC, created_at DESC").all() as unknown as ReviewRow[]
    const google: ModerationReview[] = googleRows(database).map(row => ({
      id: googleId(row.name), name: row.name, text: row.quote, rating: row.rating,
      locale: row.lang.toLowerCase() as PublicReview['locale'], source: 'google',
      status: row.hidden ? 'rejected' : 'published', originalLang: row.originalLang
    }))
    return [...native.map((row): ModerationReview => ({ ...row, source: 'site' })), ...google]
  })
}
export async function setReviewStatus(id: string, status: 'published' | 'rejected', source: ReviewSource = 'site') {
  if (!/^[a-f0-9]{64}$/.test(id)) return false
  return withDb(database => {
    if (source === 'site') {
      const update = database.prepare(`
        UPDATE client_reviews
        SET status=?, rejected_at=CASE WHEN ?='rejected' THEN COALESCE(rejected_at, ?) ELSE NULL END
        WHERE id=?
      `)
      return Number(update.run(status, status, Date.now(), id).changes) === 1
    }
    seedGoogle(database)
    const row = googleRows(database).find(r => googleId(r.name) === id)
    if (!row) return false
    if (status === 'rejected') database.prepare('INSERT OR IGNORE INTO hidden_google_reviews(name) VALUES (?)').run(row.name)
    else database.prepare('DELETE FROM hidden_google_reviews WHERE name=?').run(row.name)
    return true
  })
}
export async function submitReview(input: ReviewInput): Promise<'accepted' | 'limited'> {
  const id = createHash('sha256').update(JSON.stringify([input.name.toLowerCase(), input.text.toLowerCase()])).digest('hex')
  return withDb(database => {
    database.exec('BEGIN IMMEDIATE')
    try {
      if (database.prepare('SELECT id FROM client_reviews WHERE id=?').get(id)) {
        database.exec('COMMIT'); return 'accepted'
      }
      const now = Date.now(), hour = Math.floor(now / 3600000)
      database.prepare('DELETE FROM review_submission_quota WHERE hour < ?').run(hour)
      const quota = database.prepare('SELECT count FROM review_submission_quota WHERE hour=?').get(hour)
      if (Number(quota?.count ?? 0) >= 30) { database.exec('COMMIT'); return 'limited' }
      database.prepare('INSERT INTO review_submission_quota (hour,count) VALUES (?,1) ON CONFLICT(hour) DO UPDATE SET count=count+1').run(hour)
      database.prepare("INSERT INTO client_reviews (id,name,text,rating,locale,status,created_at) VALUES (?,?,?,?,?,'pending',?)").run(id,input.name,input.text,input.rating,input.locale,now)
      database.exec('COMMIT')
      return 'accepted'
    } catch (e) { database.exec('ROLLBACK'); throw e }
  })
}
