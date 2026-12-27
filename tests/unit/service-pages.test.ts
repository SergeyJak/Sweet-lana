import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import ServicePage, { generateStaticParams, generateMetadata } from '@/app/[locale]/services/[slug]/page'
import ServiceLinks from '@/components/ServiceLinks'
import { SERVICES } from '@/content/services'
import { LOCALES } from '@/lib/i18n'
import { BUSINESS } from '@/lib/business'
import { parseTraffic, publicPage } from '@/lib/admin-traffic'
import sitemap from '@/app/sitemap'

it('generates six distinct services in each of the three languages', () => {
  const params = generateStaticParams()
  expect(params).toHaveLength(18)
  expect(new Set(params.map(p => p.locale+'/'+p.slug)).size).toBe(18)
  expect(new Set(sitemap().map(p=>p.url)).size).toBe(sitemap().length)
})
for (const locale of LOCALES) {
  it('links all services in '+locale,()=>{
    const html = renderToStaticMarkup(React.createElement(ServiceLinks,{locale}))
    for (const service of SERVICES) {
      expect(html).toContain('href="/'+locale+'/services/'+service.slug+'"')
      expect(html).toContain(service[locale][0])
    }
  })
  for (const service of SERVICES) {
    it('renders indexable '+locale+'/'+service.slug+' with consultation and localized canonical',async()=>{
      const params=Promise.resolve({locale,slug:service.slug})
      const html=renderToStaticMarkup(await ServicePage({params}))
      const path='/'+locale+'/services/'+service.slug
      const metadata=await generateMetadata({params})
      expect(metadata.title).toBe(service[locale][1]+' | Sweet Perfect')
      expect(metadata.description).toBe(service[locale][2])
      expect(metadata.robots).toEqual({index:true,follow:true})
      expect(metadata.alternates?.canonical).toBe(path)
      expect(metadata.alternates?.languages?.['x-default']).toBe(BUSINESS.siteUrl+'/lv/services/'+service.slug)
      for (const lang of LOCALES) expect(metadata.alternates?.languages?.[lang]).toBe(BUSINESS.siteUrl+'/'+lang+'/services/'+service.slug)
      expect(html).toContain(service[locale][1])
      expect(html).toContain('href="/'+locale+'/cabinet/imanta"')
      expect(html).toContain('href="/'+locale+'/cabinet/center"')
      expect(html).toContain('https://wa.me/'+BUSINESS.whatsappNumber+'?text=')
      for (const related of service.related) expect(html).toContain('href="/'+locale+'/services/'+related+'"')
      expect(publicPage(path)).toBe(path)
      expect(parseTraffic({page:path,event:'contact',target:'whatsapp'})).toEqual({page:path,event:'contact',target:'whatsapp',source:'direct'})
    })
  }
}
it('rejects unknown services and nonpublic traffic paths', async()=>{
  const params=Promise.resolve({locale:'en',slug:'unknown'})
  expect((await generateMetadata({params})).robots).toEqual({index:false,follow:false})
  await expect(ServicePage({params})).rejects.toThrow()
  expect(publicPage('/en/services/unknown')).toBeNull()
})
