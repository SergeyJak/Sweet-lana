import { createHash } from 'node:crypto'
import { MongoServerError } from 'mongodb'
import { getMongoClient } from '@/lib/mongodb'
import { isAdminEnabled } from '@/lib/features'
import type { ReviewInput, PublicReview } from '@/lib/review-input'

type ReviewDoc = ReviewInput & { _id: string; status: 'pending' | 'published' | 'rejected'; createdAt: Date }
export function reviewsEnabled() {
  return process.env.ENABLE_CLIENT_REVIEWS === 'true' && Boolean(process.env.MONGODB_URI)
}
export function reviewSubmissionEnabled() {
  return reviewsEnabled() && isAdminEnabled() && Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD)
}
async function db() {
  return (await getMongoClient()).db(process.env.MONGODB_DB || 'sweet_lana_prod')
}
function toPublic(r: ReviewDoc): PublicReview {
  return { id: r._id, name: r.name, text: r.text, rating: r.rating, locale: r.locale }
}
export async function publishedReviews() {
  return (await (await db()).collection<ReviewDoc>('client_reviews').find({ status: 'published' }).sort({ createdAt: -1 }).limit(100).toArray()).map(toPublic)
}
export async function moderationReviews() {
  return (await (await db()).collection<ReviewDoc>('client_reviews').find({ status: { $in: ['pending', 'published'] } }).sort({ createdAt: -1 }).limit(200).toArray()).map(r => ({ ...toPublic(r), status: r.status }))
}
export async function setReviewStatus(id: string, status: 'published' | 'rejected') {
  if (!/^[a-f0-9]{64}$/.test(id)) return false
  const result = await (await db()).collection<ReviewDoc>('client_reviews').updateOne({ _id: id, status: { $in: ['pending', 'published'] } }, { $set: { status } })
  return result.matchedCount === 1
}
export async function submitReview(input: ReviewInput): Promise<'accepted' | 'limited'> {
  const database = await db()
  const id = createHash('sha256').update(JSON.stringify([input.name.toLowerCase(), input.text.toLowerCase()])).digest('hex')
  const reviews = database.collection<ReviewDoc>('client_reviews')
  if (await reviews.findOne({ _id: id }, { projection: { _id: 1 } })) return 'accepted'
  // Atomic site-wide quota; no IP addresses or tracking identifiers are stored.
  const quotas = database.collection<{ _id: string; count: number; expiresAt: Date }>('review_submission_quota')
  const now = Date.now(), hour = Math.floor(now / 3600000)
  await quotas.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
  try {
    await quotas.updateOne({ _id: String(hour), count: { $lt: 30 } }, { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((hour + 2) * 3600000) } }, { upsert: true })
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return 'limited'
    throw error
  }
  try {
    await reviews.insertOne({ ...input, _id: id, status: 'pending', createdAt: new Date(now) })
  } catch (error) {
    if (!(error instanceof MongoServerError && error.code === 11000)) throw error
  }
  return 'accepted'
}
