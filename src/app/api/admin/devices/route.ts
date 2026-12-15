import { NextRequest, NextResponse } from 'next/server'
import { isDeviceSlug } from '@/content/devices'
import { allowedOrigin, boundedJson, requireAdmin } from '@/lib/admin-request'
import { validateDeviceCopy } from '@/lib/device-copy'
import { getDeviceCopy, saveDeviceCopy } from '@/lib/device-copy-store'
import { isValidLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'
const headers = { 'Cache-Control': 'no-store' }

function selection(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get('device')
  const locale = request.nextUrl.searchParams.get('locale')
  return slug && locale && isDeviceSlug(slug) && isValidLocale(locale) ? { slug, locale } : null
}

export async function GET(request: NextRequest) {
  const denied = await requireAdmin(request)
  if (denied) return denied
  const selected = selection(request)
  if (!selected) return new NextResponse(null, { status: 400, headers })
  try {
    return NextResponse.json(getDeviceCopy(selected.slug, selected.locale), { headers })
  } catch {
    return new NextResponse(null, { status: 503, headers })
  }
}

export async function PUT(request: NextRequest) {
  const denied = await requireAdmin(request)
  if (denied) return denied
  if (!allowedOrigin(request)) return new NextResponse(null, { status: 403, headers })
  const selected = selection(request)
  if (!selected) return new NextResponse(null, { status: 400, headers })
  const payload = await boundedJson(request, 96 * 1024).catch(() => null) as { copy?: unknown; revision?: unknown } | null
  const copy = validateDeviceCopy(selected.slug, payload?.copy)
  const revision = payload?.revision
  if (!copy || typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0 || revision >= Number.MAX_SAFE_INTEGER)
    return new NextResponse(null, { status: 400, headers })
  try {
    const saved = saveDeviceCopy(selected.slug, selected.locale, copy, revision)
    return saved ? NextResponse.json(saved, { headers }) : new NextResponse(null, { status: 409, headers })
  } catch {
    return new NextResponse(null, { status: 503, headers })
  }
}
