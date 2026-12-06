import {describe,it,expect} from 'vitest'
import {resolveAdminSection,adminSectionUrl,sections} from '@/lib/admin-navigation'
describe('admin navigation',()=>{
  it('restores every section from its URL',()=>{
    for(const s of sections) expect(resolveAdminSection(new URL(adminSectionUrl(s.id),'https://example.test').searchParams.get('section'))).toBe(s.id)
  })
  it('defaults safely for missing or unknown sections',()=>{
    for(const v of [null,undefined,'bad','', ['reviews','booking']]) expect(resolveAdminSection(v)).toBe('overview')
  })
})
