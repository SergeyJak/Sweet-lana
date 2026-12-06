import { describe, expect, it } from 'vitest'
import { parseReview } from '@/lib/review-input'
const valid = { name: '  Anna  ', text: ' A thoughtful review. ', rating: 4, locale: 'en', consent: true, website: '' }
describe('review validation', () => {
  it('accepts and trims valid feedback, excluding extra fields', () => {
    expect(parseReview({ ...valid, status: 'published' })).toEqual({ name: 'Anna', text: 'A thoughtful review.', rating: 4, locale: 'en' })
  })
  it.each([{ rating: 0 }, { rating: 6 }, { rating: 2.5 }, { rating: '5' }, { consent: false }, { website: 'bot' }, { locale: 'xx' }, { name: ' ' }, { name: 'a'.repeat(61) }, { text: 'short' }, { text: 'a'.repeat(1501) }])('rejects invalid input %j', patch => {
    expect(parseReview({ ...valid, ...patch })).toBeNull()
  })
  it('accepts all supported languages and negative reviews', () => {
    for (const locale of ['lv','ru','en']) expect(parseReview({ ...valid, locale, rating: 1 })).not.toBeNull()
  })
})
