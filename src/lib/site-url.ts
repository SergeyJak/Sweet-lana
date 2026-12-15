export const DEFAULT_SITE_URL = 'https://sweetperfect.lv'
export const LEGACY_SITE_HOSTS = ['lanasweet.heysmart.lv', 'www.sweetperfect.lv', 'sweet-lana.up.railway.app']
export function canonicalSiteUrl(configured?: string) {
  if (!configured) return DEFAULT_SITE_URL
  try {
    const url = new URL(configured)
    if (!['http:', 'https:'].includes(url.protocol)) return DEFAULT_SITE_URL
    if (LEGACY_SITE_HOSTS.includes(url.hostname)) return DEFAULT_SITE_URL
    return url.origin
  } catch { return DEFAULT_SITE_URL }
}
export function legacyRedirect(requestUrl: string, host: string | null, method: string, configured?: string) {
  if (method !== 'GET' && method !== 'HEAD') return null
  const base = canonicalSiteUrl(configured)
  if (base !== DEFAULT_SITE_URL) return null
  const request = new URL(requestUrl)
  if (!LEGACY_SITE_HOSTS.includes((host || request.host).toLowerCase())) return null
  if (request.pathname.startsWith('/api/') || request.pathname.startsWith('/_next/')) return null
  const target = new URL(base)
  target.pathname = request.pathname
  target.search = request.search
  return target
}
