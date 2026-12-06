import { createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import { statSync } from 'node:fs'
import { isAdminEnabled } from '@/lib/features'
import { GOOGLE_REVIEW_EXCERPTS, type GoogleReviewExcerpt } from '@/content/site'
import type { ReviewInput, PublicReview } from '@/lib/review-input'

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
      CREATE TABLE IF NOT EXISTS client_reviews (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, text TEXT NOT NULL,
        rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
        locale TEXT NOT NULL CHECK(locale IN ('lv','ru','en')),
        status TEXT NOT NULL CHECK(status IN ('pending','published','rejected')),
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS client_reviews_status_created ON client_reviews(status, created_at);
      CREATE TABLE IF NOT EXISTS review_submission_quota (hour INTEGER PRIMARY KEY, count INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS google_review_excerpts (
        name TEXT PRIMARY KEY, lang TEXT NOT NULL, quote TEXT NOT NULL, rating INTEGER NOT NULL, position INTEGER NOT NULL
      );
    `)
    return run(database)
  } finally { database.close() }
}
export function googleReviews(): GoogleReviewExcerpt[] {
  return withDb(database => {
    database.exec('BEGIN IMMEDIATE')
    try {
      const insert = database.prepare('INSERT INTO google_review_excerpts (name, lang, quote, rating, position) VALUES (?, ?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET lang=excluded.lang, quote=excluded.quote, rating=excluded.rating, position=excluded.position')
      GOOGLE_REVIEW_EXCERPTS.forEach((r, i) => insert.run(r.name, r.lang, r.quote, r.rating, i))
      database.exec('COMMIT')
    } catch (e) { database.exec('ROLLBACK'); throw e }
    const rows = database.prepare('SELECT name, lang, quote, rating FROM google_review_excerpts ORDER BY position').all() as unknown as GoogleReviewExcerpt[]
    return rows.map(row => ({ ...row, originalLang: GOOGLE_REVIEW_EXCERPTS.find(seed => seed.name === row.name)?.originalLang }))
  })
}
export async function publishedReviews(): Promise<PublicReview[]> {
  return withDb(database => database.prepare("SELECT id, name, text, rating, locale FROM client_reviews WHERE status='published' ORDER BY created_at DESC LIMIT 100").all() as unknown as PublicReview[])
}
export async function moderationReviews(): Promise<ReviewRow[]> {
  return withDb(database => database.prepare("SELECT id, name, text, rating, locale, status FROM client_reviews WHERE status IN ('pending','published') ORDER BY (status='pending') DESC, created_at DESC LIMIT 200").all() as unknown as ReviewRow[])
}
export async function setReviewStatus(id: string, status: 'published' | 'rejected') {
  if (!/^[a-f0-9]{64}$/.test(id)) return false
  return withDb(database => Number(database.prepare("UPDATE client_reviews SET status=? WHERE id=? AND status IN ('pending','published')").run(status, id).changes) === 1)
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
