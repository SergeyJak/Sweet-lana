import { NextRequest } from 'next/server'
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from '@/lib/admin-auth'
import { isAdminEnabled } from '@/lib/features'
import { DEFAULT_SITE_URL } from '@/lib/business'

export async function requireAdmin(request: NextRequest) {
  if (!isAdminEnabled()) return new Response(null, { status: 404 })
  const username = process.env.ADMIN_USERNAME, password = process.env.ADMIN_PASSWORD
  if (!username || !password || !await verifyAdminSessionToken(request.cookies.get(ADMIN_SESSION_COOKIE)?.value, username, password)) return new Response(null, { status: 401 })
  return null
}
export function allowedOrigin(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) return false
  try {
    const configured = new URL(process.env.NEXT_PUBLIC_BASE_URL || DEFAULT_SITE_URL).origin
    const actual = new URL(request.url).origin
    return origin === configured || (process.env.NODE_ENV !== 'production' && origin === actual)
  } catch { return false }
}
export async function boundedJson(request: Request, limit = 4096): Promise<unknown> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) throw new Error('Unsupported content type')
  const reader = request.body?.getReader()
  if (!reader) throw new Error('Missing body')
  let length = 0, text = ''
  const decoder = new TextDecoder()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    length += value.byteLength
    if (length > limit) { await reader.cancel(); throw new Error('Body too large') }
    text += decoder.decode(value, { stream: true })
  }
  return JSON.parse(text + decoder.decode())
}
