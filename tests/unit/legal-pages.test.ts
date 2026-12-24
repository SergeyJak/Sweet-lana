import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import LegalDocument,{generateStaticParams,generateMetadata} from '@/app/[locale]/[legal]/page'
import {LEGAL,LEGAL_PAGES} from '@/content/legal'
import {LOCALES} from '@/lib/i18n'

it('generates exactly nine translated legal documents',()=>{
  expect(generateStaticParams()).toHaveLength(9)
})
for(const locale of LOCALES) for(const legal of LEGAL_PAGES) {
  it('renders '+locale+'/'+legal+' with controller contact and language alternatives',async()=>{
    const params=Promise.resolve({locale,legal})
    const html=renderToStaticMarkup(await LegalDocument({params}))
    expect(html).toContain(LEGAL[locale][legal].title)
    expect(html).toContain('+37126830682')
    expect(html).toContain('Svetlana Petrova')
    for(const lang of LOCALES) expect(html).toContain('href="/'+lang+'/'+legal+'"')
    expect((await generateMetadata({params})).alternates?.canonical).toBe('/'+locale+'/'+legal)
  })
}
