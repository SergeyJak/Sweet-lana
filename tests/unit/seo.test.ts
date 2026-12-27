import { SERVICES } from '@/content/services'
import { DEVICES } from '@/content/devices'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SITE_URL } from '@/lib/business'
import { canonicalSiteUrl, legacyRedirect } from '@/lib/site-url'
import { publicEntities } from '@/lib/seo/public-entities'
import { getHreflangAlternates } from '@/lib/i18n'
import sitemap from '@/app/sitemap'
import robots from '@/app/robots'
import { metadata } from '@/app/[locale]/layout'

afterEach(() => vi.unstubAllEnvs())

describe('organic search visibility', () => {
  it('uses the canonical public domain by default', () => {
    expect(DEFAULT_SITE_URL).toBe('https://sweetperfect.lv')
  })
  it('migrates only known legacy hosts and preserves localized paths and queries', () => {
    expect(canonicalSiteUrl('https://lanasweet.heysmart.lv')).toBe(DEFAULT_SITE_URL)
    for (const host of ['lanasweet.heysmart.lv','www.sweetperfect.lv','sweet-lana.up.railway.app']) {
      expect(legacyRedirect('https://'+host+'/ru/cabinet/imanta?x=1',host,'GET')?.href).toBe('https://sweetperfect.lv/ru/cabinet/imanta?x=1')
      expect(legacyRedirect('https://'+host+'/api/appointments',host,'POST')).toBeNull()
    }
    expect(legacyRedirect('http://127.0.0.1:3000/lv','127.0.0.1:3000','GET','http://127.0.0.1:3000')).toBeNull()
  })
  it('identifies the same specialist and distinct locations without unverified ratings', () => {
    const graph = publicEntities('lv')['@graph']
    expect(graph.find(x=>x['@type']==='Person')).toMatchObject({name:'Svetlana Petrova',workLocation:[{'@id':DEFAULT_SITE_URL+'/#sweet-perfect'},{'@id':DEFAULT_SITE_URL+'/#liderm-location'}]})
    expect(graph.find(x=>x['@type']==='BeautySalon')).toMatchObject({address:{streetAddress:'Dammes iela 46A'}})
    expect(graph.find(x=>x['@type']==='Place')).toMatchObject({address:{streetAddress:'Hanzas iela 24-2N'}})
    expect(JSON.stringify(graph)).not.toContain('aggregateRating')
  })
  it.each(['lv', 'ru', 'en'] as const)('uses the existing portrait as the primary homepage image for %s', locale => {
    const graph = publicEntities(locale)['@graph']
    const pageUrl = DEFAULT_SITE_URL + '/' + locale
    expect(graph.find(x => x['@type'] === 'WebPage')).toMatchObject({
      '@id': pageUrl + '#webpage',
      url: pageUrl,
      inLanguage: locale,
      mainEntity: { '@id': DEFAULT_SITE_URL + '/#svetlana' },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        contentUrl: DEFAULT_SITE_URL + '/optimized/svetlana-portrait.webp',
      },
    })
  })
  it('generates localized alternatives with an explicit base URL', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://example.com/')
    expect(getHreflangAlternates('/gallery')).toEqual({
      lv: 'https://example.com/lv/gallery', ru: 'https://example.com/ru/gallery',
      en: 'https://example.com/en/gallery', 'x-default': 'https://example.com/lv/gallery',
    })
  })
  it('allows public crawling while blocking administrative paths', () => {
    const config = robots()
    expect(config.rules).toEqual(['*','Googlebot','bingbot','OAI-SearchBot','ChatGPT-User'].map(userAgent=>({userAgent,allow:'/',disallow:['/admin','/login','/api/']})))
    expect(config.sitemap).toBe('https://sweetperfect.lv/sitemap.xml')
    expect(metadata.robots).toEqual({ index: true, follow: true })
  })
  it('includes home, both studios, certificates and device pages in all languages, without unfinished gallery URLs', () => {
    const urls = sitemap().map(item => item.url)
    expect(urls).toHaveLength(3 * (4 + DEVICES.length + SERVICES.length))
    for (const locale of ['lv', 'ru', 'en']) {
      expect(urls).toContain(`https://sweetperfect.lv/${locale}`)
      expect(urls).toContain(`https://sweetperfect.lv/${locale}/cabinet/imanta`)
      expect(urls).toContain(`https://sweetperfect.lv/${locale}/cabinet/center`)
      expect(urls).toContain(`https://sweetperfect.lv/${locale}/certificates`)
      for (const service of SERVICES) {
        expect(urls).toContain(`https://sweetperfect.lv/${locale}/services/${service.slug}`)
      }
      for (const device of DEVICES) {
        expect(urls).toContain(`https://sweetperfect.lv/${locale}/cabinet/center/device/${device.slug}`)
      }
    }
    expect(urls.join(' ')).not.toContain('/gallery')
    expect(sitemap()[0]?.alternates?.languages?.['x-default']).toBe('https://sweetperfect.lv/lv')
  })
})
