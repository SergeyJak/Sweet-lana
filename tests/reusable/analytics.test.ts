import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  isAnalyticsPage, readAnalyticsConsent, setAnalyticsConsent,
  trackAnalyticsPage,
} from '@/lib/analytics'

const id = 'G-TEST123'
const optOut = `ga-disable-${id}`
const origin = 'https://sweetperfect.lv'
const scripts: Array<{ id: string; src: string; referrerPolicy: string }> = []
let browser: { dataLayer?: IArguments[]; [optOut]?: boolean }
const location = { hostname: 'sweetperfect.lv', pathname: '/lv' }
const cookieWrites: string[] = []

const commands = () => browser.dataLayer?.map(args => Array.from(args)) ?? []
const events = () => commands().filter(args => args[0] === 'event')

beforeEach(() => {
  scripts.length = 0
  location.pathname = '/lv'
  cookieWrites.length = 0
  browser = {}
  vi.stubGlobal('window', browser)
  vi.stubGlobal('location', location)
  vi.stubGlobal('document', {
    referrer: 'https://www.google.lv/search?q=PRIVATE',
    get cookie() { return 'sweetperfect_ga=client; sweetperfect_ga_TEST123=session; preferred-language=lv' },
    set cookie(value: string) { cookieWrites.push(value) },
    getElementById: (scriptId: string) => scripts.find(script => script.id === scriptId),
    createElement: () => ({}),
    head: { appendChild: (script: typeof scripts[number]) => scripts.push(script) },
  })
  setAnalyticsConsent(id, null)
  cookieWrites.length = 0
})

afterEach(() => vi.unstubAllGlobals())

describe('consent-controlled Google Analytics', () => {
  it.each([null, 'essential'] as const)('loads no tag and emits no events for %s', choice => {
    setAnalyticsConsent(id, choice)
    trackAnalyticsPage('/lv')
    expect(scripts).toEqual([])
    expect(commands()).toEqual([])
    expect(browser[optOut]).toBe(true)
  })

  it('initializes one analytics-only tag after consent', () => {
    setAnalyticsConsent(id, 'analytics')
    setAnalyticsConsent(id, 'analytics')
    expect(scripts).toMatchObject([{
      src: `https://www.googletagmanager.com/gtag/js?id=${id}`,
      referrerPolicy: 'no-referrer',
    }])
    expect(commands()[0]).toEqual(['consent', 'default', {
      analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    }])
    expect(commands()[1][2]).toMatchObject({ analytics_storage: 'granted', ad_storage: 'denied' })
    expect(commands()[2][1]).toMatchObject({
      send_page_view: false, allow_google_signals: false,
      allow_ad_personalization_signals: false, page_referrer: 'https://www.google.com/',
    })
    expect(JSON.stringify(commands())).not.toContain('PRIVATE')
  })

  it('only emits homepage views and never detailed treatment or contact events', () => {
    setAnalyticsConsent(id, 'analytics')
    trackAnalyticsPage('/ru/cabinet/center/device/private-procedure')
    trackAnalyticsPage('/ru/cabinet/imanta')
    trackAnalyticsPage('/ru')
    trackAnalyticsPage('/ru')
    expect(events()).toEqual([
      ['event', 'page_view', { page_location: origin + '/ru', send_to: id }],
    ])
  })

  it('does not load the tag on cabinet, treatment or booking pages even with consent', () => {
    location.pathname = '/lv/cabinet/imanta'
    setAnalyticsConsent(id, 'analytics')
    expect(scripts).toEqual([])
    expect(events()).toEqual([])
    expect(browser[optOut]).toBe(true)
  })

  it('stops events and expires only its own cookies when consent is withdrawn', () => {
    setAnalyticsConsent(id, 'analytics')
    setAnalyticsConsent(id, 'essential')
    trackAnalyticsPage('/lv')
    expect(events()).toEqual([])
    expect(browser[optOut]).toBe(true)
    expect(cookieWrites.map(cookie => cookie.split('=')[0]).sort()).toEqual([
      'sweetperfect_ga', 'sweetperfect_ga', 'sweetperfect_ga_TEST123', 'sweetperfect_ga_TEST123',
    ])
    setAnalyticsConsent(id, 'analytics')
    expect(browser[optOut]).toBe(false)
    expect(scripts).toHaveLength(1)
  })

  it('ignores a legacy or expired consent value', () => {
    expect(readAnalyticsConsent('all', 100)).toBeNull()
    expect(readAnalyticsConsent('{"choice":"analytics","expires":100}', 100)).toBeNull()
    expect(readAnalyticsConsent('{"choice":"analytics","expires":101}', 100)).toBe('analytics')
  })

  it('only permits exact localized homepage routes', () => {
    for (const page of ['/lv', '/ru', '/en/']) expect(isAnalyticsPage(page)).toBe(true)
    for (const page of ['/lv/cabinet/imanta', '/ru/certificates', '/en/cabinet/center/device/foo', '/admin', '/lv?private=1']) expect(isAnalyticsPage(page)).toBe(false)
  })
})
