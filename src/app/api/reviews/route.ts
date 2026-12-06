import { NextResponse } from 'next/server'
import { GOOGLE_REVIEW_EXCERPTS } from '@/content/site'
import { parseReview } from '@/lib/review-input'
import { googleReviews, publishedReviews, reviewsEnabled, reviewSubmissionEnabled, submitReview } from '@/lib/client-reviews'

export const dynamic = 'force-dynamic'
const headers = { 'Cache-Control': 'no-store' }
export async function GET() {
  if (!reviewsEnabled()) return NextResponse.json({ reviews: [], googleReviews: GOOGLE_REVIEW_EXCERPTS, enabled: false }, { headers })
  try {
    return NextResponse.json({ reviews: await publishedReviews(), googleReviews: googleReviews(), enabled: reviewSubmissionEnabled() }, { headers })
  } catch {
    return NextResponse.json({ reviews: [], enabled: false }, { headers, status: 503 })
  }
}
export async function POST(request: Request) {
  if (!reviewSubmissionEnabled()) return new Response(null, { status: 404 })
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return new Response(null, { status: 415 })
  const reader = request.body?.getReader()
  if (!reader) return new Response(null, { status: 400 })
  let raw = '', size = 0
  const decoder = new TextDecoder()
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 12000) { await reader.cancel(); return new Response(null, { status: 413 }) }
      raw += decoder.decode(value, { stream: true })
    }
    raw += decoder.decode()
  } catch { return new Response(null, { status: 400 }) }
  let input
  try { input = parseReview(JSON.parse(raw)) } catch { return new Response(null, { status: 400 }) }
  if (!input) return new Response(null, { status: 400 })
  try {
    const result = await submitReview(input)
    if (result === 'limited') return new Response(null, { status: 429, headers: { 'Retry-After': '3600' } })
    return NextResponse.json({ ok: true }, { status: 202, headers })
  } catch { return new Response(null, { status: 503 }) }
}
