import { BUSINESS } from '@/lib/business'
import { CABINET_COPY, HOME_COPY } from '@/content/site'
import type { Locale } from '@/lib/i18n'

export function publicEntities(locale: Locale) {
  const base = BUSINESS.siteUrl, person = base+'/#svetlana', site = base+'/#website', studio = base+'/#sweet-perfect', center = base+'/#liderm-location'
  const homeUrl = base + '/' + locale
  const portraitUrl = base + '/optimized/svetlana-portrait.webp'
  const copy = CABINET_COPY[locale]
  const role = {lv:'Kosmētiķe',ru:'Косметолог',en:'Cosmetologist'}[locale]
  const address = (streetAddress:string) => ({'@type':'PostalAddress',streetAddress,addressLocality:'Rīga',addressCountry:'LV'})
  return {
    '@context':'https://schema.org',
    '@graph':[
      {'@type':'WebSite','@id':site,url:base,name:BUSINESS.name,alternateName:'Sweet Perfect',inLanguage:['lv','ru','en'],publisher:{'@id':person}},
      {
        '@type': 'WebPage',
        '@id': homeUrl + '#webpage',
        url: homeUrl,
        inLanguage: locale,
        isPartOf: { '@id': site },
        mainEntity: { '@id': person },
        primaryImageOfPage: { '@type': 'ImageObject', contentUrl: portraitUrl },
      },
      {'@type':'Person','@id':person,name:'Svetlana Petrova',alternateName:'Светлана Петрова',jobTitle:role,description:HOME_COPY[locale].heroBlurb,url:homeUrl,image:portraitUrl,sameAs:[BUSINESS.instagram],workLocation:[{'@id':studio},{'@id':center}]},
      {'@type':'BeautySalon','@id':studio,name:'Sweet Perfect',description:copy.imanta.description,url:base+'/'+locale+'/cabinet/imanta',address:address(BUSINESS.streetAddress),telephone:BUSINESS.phoneE164,hasMap:BUSINESS.googleReviewsUrl,image:base+'/sweet-perfect-vanity-gray-pink.webp'},
      {'@type':'Place','@id':center,name:'Liderm',url:base+'/'+locale+'/cabinet/center',address:address(BUSINESS.centerStreetAddress)},
      ...(['imanta','center'] as const).flatMap(c=>copy[c].services.map((name,i)=>({'@type':'Service','@id':base+'/#'+c+'-service-'+i,name,provider:{'@id':person},areaServed:{'@type':'City',name:'Rīga'},availableChannel:{'@type':'ServiceChannel',serviceLocation:{'@id':c==='imanta'?studio:center},serviceUrl:base+'/'+locale+'/cabinet/'+c}})))
    ]
  }
}
export function entityJson(locale: Locale) { return JSON.stringify(publicEntities(locale)).replace(/</g,'\\u003c') }
