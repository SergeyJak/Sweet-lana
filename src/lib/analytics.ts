const site = 'https://sweetperfect.lv'
const scriptId = 'sweet-lana-google-analytics'
const cookiePrefix = 'sweetperfect'
const cookieLifetime = 90 * 24 * 60 * 60
const denied = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
}

declare global {
  interface Window {
    dataLayer?: IArguments[]
    gtag?: (...args: unknown[]) => void
    [optOut: `ga-disable-${string}`]: boolean | undefined
  }
}

export type AnalyticsConsent = 'analytics' | 'essential'
export const consentKey = 'sweet-perfect-analytics-consent-v1'
export const consentLifetime = 180 * 24 * 60 * 60 * 1000
type Conversion = 'booking_request_submitted' | 'whatsapp_click'

let activeId: string | undefined
let lastPage: string | undefined

export function isMeasurementId(value: string | undefined): value is string {
  return /^G-[A-Z0-9]{4,20}$/.test(value ?? '')
}

export function readAnalyticsConsent(value: string | null, now = Date.now()): AnalyticsConsent | null {
  try {
    const saved = JSON.parse(value ?? 'null')
    if (!saved || typeof saved.expires !== 'number' || saved.expires <= now) return null
    return saved.choice === 'analytics' || saved.choice === 'essential' ? saved.choice : null
  } catch {
    return null
  }
}

function safePage(pathname: string) {
  const match = /^\/(lv|ru|en)(?=\/|$)/.exec(pathname)
  const locale = match?.[1] ?? 'lv'
  const cabinet = /^\/(?:lv|ru|en)\/cabinet\/(imanta|center)\/?$/.exec(pathname)?.[1]
  return site + '/' + locale + (cabinet ? '/cabinet/' + cabinet : '')
}

function safeReferrer() {
  try {
    const host = new URL(document.referrer).hostname
    if (/^(www\.)?google\.(com|lv|ru|co\.uk)$/.test(host)) return 'https://www.google.com/'
  } catch {
    // An empty referrer is normal for direct navigation.
  }
  return site + '/'
}

export function setAnalyticsConsent(id: string, choice: AnalyticsConsent | null) {
  if (!isMeasurementId(id)) return
  if (choice !== 'analytics') {
    pauseAnalytics(id)
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=')[0]
      if (/^sweetperfect_ga(?:_[A-Z0-9]+)?$/.test(name)) {
        document.cookie = `${name}=; Max-Age=0; Path=/; Secure; SameSite=Lax`
        document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${location.hostname}; Secure; SameSite=Lax`
      }
    }
    return
  }
  if (activeId === id) return
  window[`ga-disable-${id}`] = false
  activeId = id
  window.dataLayer ??= []
  window.gtag ??= function () {
    window.dataLayer!.push(arguments)
  }
  const gtag = window.gtag
  const referrer = safeReferrer()
  gtag('consent', 'default', denied)
  gtag('consent', 'update', { ...denied, analytics_storage: 'granted' })
  gtag('set', {
    send_page_view: false,
    page_location: safePage(location.pathname),
    page_title: 'Sweet Perfect',
    page_referrer: referrer,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    ignore_referrer: referrer === site + '/',
  })

  if (!document.getElementById(scriptId)) {
    gtag('js', new Date())
    gtag('config', id, {
      cookie_domain: 'none',
      cookie_prefix: cookiePrefix,
      cookie_expires: cookieLifetime,
      cookie_update: false,
      cookie_flags: 'SameSite=Lax;Secure',
    })
    const script = document.createElement('script')
    script.id = scriptId
    script.async = true
    script.referrerPolicy = 'no-referrer'
    script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`
    document.head.appendChild(script)
  }
}

export function pauseAnalytics(id: string) {
  window[`ga-disable-${id}`] = true
  activeId = undefined
  lastPage = undefined
}

export function trackAnalyticsPage(pathname: string) {
  if (!activeId || lastPage === pathname) return
  lastPage = pathname
  const page = { page_location: safePage(pathname) }
  const gtag = window.gtag
  gtag?.('set', page)
  gtag?.('event', 'page_view', { ...page, send_to: activeId })
}

export function trackAnalyticsConversion(event: Conversion) {
  if (!activeId || (event !== 'booking_request_submitted' && event !== 'whatsapp_click')) return
  window.gtag?.('event', event, {
    send_to: activeId,
    page_location: safePage(location.pathname),
  })
}

export function isWhatsAppLink(href: string) {
  try {
    const url = new URL(href)
    return url.protocol === 'https:' &&
      (url.hostname === 'wa.me' || url.hostname === 'whatsapp.com' || url.hostname.endsWith('.whatsapp.com'))
  } catch {
    return false
  }
}
