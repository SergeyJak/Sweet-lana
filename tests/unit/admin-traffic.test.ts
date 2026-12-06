import { beforeEach,afterEach,describe,it,expect,vi } from 'vitest'
import { mkdtempSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseTraffic,recordTraffic,trafficSummary } from '@/lib/admin-traffic'
import { takeLoginAttempt } from '@/lib/login-throttle'
const visitor='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',session='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const event={visitor,session,page:'/ru',event:'view' as const,source:'google',target:''}
let dir:string
beforeEach(()=>{dir=mkdtempSync(join(tmpdir(),'sweet-admin-'));vi.stubEnv('ADMIN_DATA_DIR',dir)})
afterEach(()=>{vi.unstubAllEnvs();rmSync(dir,{recursive:true,force:true})})
describe('traffic and login storage',()=>{
 it('rejects private paths, query strings and invalid events',()=>{
   for(const page of ['/admin','/ru?email=private','/ru/cabinet/unknown'])expect(parseTraffic({...event,page})).toBeNull()
   expect(parseTraffic({...event,event:'contact',target:'private'})).toBeNull()
   expect(parseTraffic(event)).toEqual(event)
 })
 it('counts views, sessions, visitors, returning visitors and contacts, excluding bots and duplicates',()=>{
   const now=Date.parse('2026-12-06T10:00:00Z')
   recordTraffic(event,'Chrome',now-20000)
   recordTraffic(event,'Chrome',now-19000)
   recordTraffic({...event,session:visitor},'Mobile',now-10000)
   recordTraffic({...event,event:'contact',target:'whatsapp'},'Chrome',now-5000)
   recordTraffic({...event,visitor:session},'Googlebot',now-4000)
   const result=trafficSummary(7,now)
   expect(result).toMatchObject({views:2,sessions:2,uniqueVisitors:1,returningVisitors:1,contactClicks:1})
   expect(result.trend[result.trend.length - 1]).toEqual({date:'2026-12-06',views:2})
 })
 it('limits login attempts across SQLite connections',()=>{
   const now=Date.parse('2026-12-06T10:00:00Z')
   for(let i=0;i<30;i++)expect(takeLoginAttempt(now)).toBe(true)
   expect(takeLoginAttempt(now)).toBe(false)
   expect(takeLoginAttempt(now+300000)).toBe(true)
 })
})
