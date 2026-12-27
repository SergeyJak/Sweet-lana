import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import ServicePage, { generateStaticParams, generateMetadata } from '@/app/[locale]/guides/[slug]/page'
import ServiceLinks from '@/components/ServiceLinks'
import CabinetPage from '@/app/[locale]/cabinet/[slug]/page'
import { SERVICES } from '@/content/services'
import { LOCALES } from '@/lib/i18n'
import { BUSINESS } from '@/lib/business'
import { parseTraffic, publicPage } from '@/lib/admin-traffic'
import sitemap from '@/app/sitemap'

it('generates six distinct informational guides in each of the three languages', () => {
  const params = generateStaticParams()
  expect(params).toHaveLength(18)
  expect(new Set(params.map(p => p.locale+'/'+p.slug)).size).toBe(18)
  expect(new Set(sitemap().map(p=>p.url)).size).toBe(sitemap().length)
})
for (const locale of LOCALES) {
  it('links all informational guides in '+locale,()=>{
    const html = renderToStaticMarkup(React.createElement(ServiceLinks,{locale}))
    for (const service of SERVICES) {
      expect(html).toContain('href="/'+locale+'/guides/'+service.slug+'"')
      expect(html).toContain(service[locale][0])
    }
  })
  for (const service of SERVICES) {
    it('renders indexable '+locale+'/'+service.slug+' with general contact and localized canonical',async()=>{
      const params=Promise.resolve({locale,slug:service.slug})
      const html=renderToStaticMarkup(await ServicePage({params}))
      const path='/'+locale+'/guides/'+service.slug
      const metadata=await generateMetadata({params})
      expect(metadata.title).toBe(service[locale][1]+' | Sweet Perfect, '+{lv:'Rīga',ru:'Рига',en:'Riga'}[locale])
      expect(metadata.description).toBe(service[locale][2])
      expect(metadata.robots).toEqual({index:true,follow:true})
      expect(metadata.alternates?.canonical).toBe(path)
      expect(metadata.alternates?.languages?.['x-default']).toBe(BUSINESS.siteUrl+'/lv/guides/'+service.slug)
      for (const lang of LOCALES) expect(metadata.alternates?.languages?.[lang]).toBe(BUSINESS.siteUrl+'/'+lang+'/guides/'+service.slug)
      expect(html).toContain(service[locale][1])
      const article = html.split('<article')[1].split('</article>')[0]
      expect(article).not.toContain('/cabinet/')
      expect(article).not.toContain(BUSINESS.streetAddress)
      expect(article).not.toContain(BUSINESS.centerStreetAddress)
      expect(article).toContain('href="https://wa.me/'+BUSINESS.whatsappNumber+'"')
      expect(article).not.toContain('https://wa.me/'+BUSINESS.whatsappNumber+'?text=')
      expect(metadata.openGraph).toMatchObject({type:'article'})
      expect(metadata.description).not.toMatch(/Svetlan|Светлан/i)
      expect(article).toContain({lv:'Informatīvs materiāls',ru:'Информационный материал',en:'Educational information'}[locale])
      for (const related of service.related) expect(html).toContain('href="/'+locale+'/guides/'+related+'"')
      expect(publicPage(path)).toBe(path)
      expect(parseTraffic({page:path,event:'contact',target:'whatsapp'})).toEqual({page:path,event:'contact',target:'whatsapp',source:'direct'})
    })
  }
}
it('rejects unknown services and nonpublic traffic paths', async()=>{
  const params=Promise.resolve({locale:'en',slug:'unknown'})
  expect((await generateMetadata({params})).robots).toEqual({index:false,follow:false})
  await expect(ServicePage({params})).rejects.toThrow()
  expect(publicPage('/en/guides/unknown')).toBeNull()
})

it('does not imply treatment availability by linking informational material in cabinet service lists',async()=>{
  for (const locale of LOCALES) {
    for (const slug of ['imanta','center']) {
      const html=renderToStaticMarkup(await CabinetPage({params:Promise.resolve({locale,slug})}))
      expect(html).not.toContain('/services/')
      expect(html).not.toContain('/guides/')
    }
  }
})
