import { NextRequest, NextResponse } from 'next/server'
import { isAdminEnabled } from '@/lib/features'
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from '@/lib/admin-auth'
import { moderationReviews, reviewsEnabled, setReviewStatus } from '@/lib/client-reviews'

export const dynamic = 'force-dynamic'
async function guard(request: NextRequest) {
  if (!isAdminEnabled() || !reviewsEnabled()) return new Response(null, { status: 404 })
  const username = process.env.ADMIN_USERNAME, password = process.env.ADMIN_PASSWORD
  if (!username || !password || !await verifyAdminSessionToken(request.cookies.get(ADMIN_SESSION_COOKIE)?.value, username, password)) return new Response(null, { status: 401 })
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
  if (request.headers.get('origin') && request.headers.get('origin') !== request.nextUrl.origin &&
      request.headers.get('origin') !== process.env.NEXT_PUBLIC_BASE_URL) return new Response(null, { status: 403 })
  if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null, { status: 415 })
  const body = await request.json().catch(() => null)
  if (typeof body?.id !== 'string' || (body.status !== 'published' && body.status !== 'rejected')) return new Response(null, { status: 400 })
  try { return new Response(null, { status: await setReviewStatus(body.id, body.status) ? 204 : 404 }) }
  catch { return new Response(null, { status: 503 }) }
}
