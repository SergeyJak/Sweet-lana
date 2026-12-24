import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { cleanupRejectedReviews, moderationReviews, setReviewStatus, submitReview } from '@/lib/client-reviews'

const day = 86400000
const now = Date.parse('2026-12-24T11:00:00Z')
let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'review-retention-'))
  vi.stubEnv('REVIEWS_DATA_DIR', dir)
  vi.spyOn(Date, 'now').mockReturnValue(now)
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  rmSync(dir, { recursive: true, force: true })
})

async function siteReviews() {
  return (await moderationReviews()).filter(review => review.source === 'site')
}

it('expires only hidden site reviews and starts a fresh period after republication', async () => {
  for (const name of ['hidden', 'restored', 'pending']) {
    await submitReview({ name, text: 'Test review text', rating: 5, locale: 'en' })
  }
  const rows = await siteReviews()
  const id = (name: string) => rows.find(row => row.name === name)!.id
  await setReviewStatus(id('hidden'), 'rejected')
  await setReviewStatus(id('restored'), 'rejected')
  vi.mocked(Date.now).mockReturnValue(now + 29 * day)
  await setReviewStatus(id('hidden'), 'rejected')
  await setReviewStatus(id('restored'), 'published')
  cleanupRejectedReviews(now + 30 * day - 1)
  expect(await siteReviews()).toHaveLength(3)
  cleanupRejectedReviews(now + 30 * day)
  expect((await siteReviews()).map(row => row.name).sort()).toEqual(['pending', 'restored'])
  vi.mocked(Date.now).mockReturnValue(now + 31 * day)
  await setReviewStatus(id('restored'), 'rejected')
  cleanupRejectedReviews(now + 60 * day)
  expect(await siteReviews()).toHaveLength(2)
  cleanupRejectedReviews(now + 61 * day)
  expect((await siteReviews()).map(row => row.name)).toEqual(['pending'])
})

it('gives legacy hidden reviews a full recovery period starting at first cleanup', async () => {
  const db = new DatabaseSync(join(dir, 'reviews.sqlite'))
  try {
    db.exec(`CREATE TABLE client_reviews (
      id TEXT PRIMARY KEY, name TEXT, text TEXT, rating INTEGER, locale TEXT, status TEXT, created_at INTEGER
    );
    INSERT INTO client_reviews VALUES ('old', 'Test', 'Sample review', 4, 'lv', 'rejected', 1)`)
  } finally { db.close() }
  cleanupRejectedReviews(now)
  cleanupRejectedReviews(now + 29 * day)
  expect(await siteReviews()).toHaveLength(1)
  cleanupRejectedReviews(now + 30 * day)
  expect(await siteReviews()).toHaveLength(0)
})
