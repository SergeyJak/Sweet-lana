import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, allowedOrigin, boundedJson } from '@/lib/admin-request'
import { moderationReviews, reviewsEnabled, setReviewStatus } from '@/lib/client-reviews'

export const dynamic = 'force-dynamic'
async function guard(request: NextRequest) {
  const denied = await requireAdmin(request)
  if (denied) return denied
  if (!reviewsEnabled()) return new Response(null, { status: 404 })
  return null
}
export async function GET(request: NextRequest) {
  const denied = await guard(request)
  if (denied) return denied
  try { return NextResponse.json({ reviews: await moderationReviews() }, { headers: { 'Cache-Control': 'no-store' } }) }
  catch { return new Response(null, { status: 503 }) }
}
export async function PATCH(request: NextRequest) {
  const denied = await guard(request)
  if (denied) return denied
  if (!allowedOrigin(request)) return new Response(null, { status: 403 })
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return new Response(null, { status: 415 })
  const body = await boundedJson(request).catch(() => null) as { id?: unknown; status?: unknown; source?: unknown } | null
  if (typeof body?.id !== 'string' || (body.status !== 'published' && body.status !== 'rejected') || (body.source !== 'site' && body.source !== 'google')) return new Response(null, { status: 400 })
  try { return new Response(null, { status: await setReviewStatus(body.id, body.status, body.source) ? 204 : 404 }) }
  catch { return new Response(null, { status: 503 }) }
}
