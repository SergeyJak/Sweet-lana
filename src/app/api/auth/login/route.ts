import { createHash, timingSafeEqual } from 'node:crypto'
import { allowedOrigin, boundedJson } from '@/lib/admin-request'
import { takeLoginAttempt } from '@/lib/login-throttle'
import { isAdminEnabled } from '@/lib/features'
import { NextRequest, NextResponse } from 'next/server'
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
} from '@/lib/admin-auth'

export async function POST(request: NextRequest) {
  if (!isAdminEnabled()) return new Response(null, { status: 404 })

  const configuredUsername = process.env.ADMIN_USERNAME
  const configuredPassword = process.env.ADMIN_PASSWORD

  if (!configuredUsername || !configuredPassword) {
    return NextResponse.json(
      { error: 'Admin access is not configured.' },
      { status: 503 }
    )
  }

  if ((process.env.NODE_ENV === 'production' || request.headers.has('origin')) && !allowedOrigin(request)) return new Response(null, { status: 403 })
  try { if (!takeLoginAttempt()) return new Response(null, { status: 429, headers: { 'Retry-After': '300' } }) }
  catch { return new Response(null, { status: 503 }) }
  const body = await boundedJson(request).catch(() => null) as { username?: unknown; password?: unknown } | null
  const equal = (a: string, b: string) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest())
  const username = typeof body?.username === 'string' ? body.username : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  if (
    !equal(username, configuredUsername) ||
    !equal(password, configuredPassword)
  ) {
    return NextResponse.json(
      { error: 'Nepareizs lietotājvārds vai parole.' },
      { status: 401 }
    )
  }

  const token = await createAdminSessionToken(
    configuredUsername,
    configuredPassword
  )

  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: ADMIN_SESSION_MAX_AGE,
  })

  return response
}
