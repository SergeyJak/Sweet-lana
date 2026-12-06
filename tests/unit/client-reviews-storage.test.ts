import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { googleReviews, moderationReviews, publishedReviews, setReviewStatus, submitReview } from '@/lib/client-reviews'
let dir: string
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'sweet-reviews-'))
  vi.stubEnv('REVIEWS_DATA_DIR', dir)
})
afterEach(() => { vi.unstubAllEnvs(); rmSync(dir, { recursive: true, force: true }) })
describe('persistent SQLite reviews', () => {
  it('seeds verified Google excerpts without duplicates', () => {
    expect(googleReviews()).toHaveLength(21)
    expect(googleReviews()).toHaveLength(21)
    expect(existsSync(join(dir,'reviews.sqlite'))).toBe(true)
  })
  it('stores pending reviews and publishes only after moderation', async () => {
    const input = { name: 'Test', text: 'Example review', rating: 1, locale: 'en' as const }
    expect(await submitReview(input)).toBe('accepted')
    expect(await submitReview(input)).toBe('accepted')
    expect(await publishedReviews()).toEqual([])
    const pending = (await moderationReviews()).filter(r=>r.source==='site')
    expect(pending).toHaveLength(1)
    expect(await setReviewStatus(pending[0].id,'published')).toBe(true)
    expect(await publishedReviews()).toEqual([{ ...input, id: pending[0].id }])
    expect(await setReviewStatus(pending[0].id,'rejected')).toBe(true)
    expect(await publishedReviews()).toEqual([])
    expect((await moderationReviews()).find(r=>r.id===pending[0].id)?.status).toBe('rejected')
    expect(await setReviewStatus(pending[0].id,'published')).toBe(true)
    expect(await publishedReviews()).toEqual([{ ...input, id: pending[0].id }])
  })
  it('seeds Google reviews from admin, hides persistently through reseeding and restores them', async () => {
    const initial = await moderationReviews()
    expect(initial).toHaveLength(21)
    expect(initial.every(r=>r.source==='google' && r.status==='published')).toBe(true)
    const row=initial[0]
    expect(await setReviewStatus(row.id,'rejected','google')).toBe(true)
    expect(googleReviews()).toHaveLength(20)
    expect(googleReviews().some(r=>r.name===row.name)).toBe(false)
    expect((await moderationReviews()).find(r=>r.id===row.id)?.status).toBe('rejected')
    expect(await setReviewStatus(row.id,'published','google')).toBe(true)
    expect(googleReviews()).toHaveLength(21)
    expect(await setReviewStatus('0'.repeat(64),'rejected','google')).toBe(false)
  })
  it('limits submissions across connections', async () => {
    for(let i=0;i<30;i++) expect(await submitReview({name:'Test',text:'Example review '+i,rating:5,locale:'en'})).toBe('accepted')
    expect(await submitReview({name:'Test',text:'Example review 30',rating:5,locale:'en'})).toBe('limited')
  })
})
