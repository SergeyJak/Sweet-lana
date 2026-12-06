import type { Locale } from '@/lib/i18n'

export type ReviewInput = { name: string; text: string; rating: number; locale: Locale }
export type PublicReview = ReviewInput & { id: string }
export type ReviewSource = 'google' | 'site'
export type ReviewStatus = 'pending' | 'published' | 'rejected'
export type ModerationReview = PublicReview & { source: ReviewSource; status: ReviewStatus; originalLang?: 'LV' }
export function parseReview(value: unknown): ReviewInput | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  if (typeof v.name !== 'string' || typeof v.text !== 'string' ||
      typeof v.rating !== 'number' || !Number.isInteger(v.rating) || v.rating < 1 || v.rating > 5 ||
      (v.locale !== 'lv' && v.locale !== 'ru' && v.locale !== 'en') ||
      v.consent !== true || (v.website !== undefined && v.website !== '')) return null
  const name = v.name.trim(), text = v.text.trim()
  if (name.length < 1 || name.length > 60 || text.length < 10 || text.length > 1500) return null
  return { name, text, rating: v.rating, locale: v.locale }
}
