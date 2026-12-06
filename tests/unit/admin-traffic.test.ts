import { beforeEach,afterEach,describe,it,expect,vi } from 'vitest'
import { mkdtempSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { withAdminDb } from '@/lib/admin-db'
import { parseTraffic,recordTraffic,trafficSummary,pageRequestEvent } from '@/lib/admin-traffic'
import { takeLoginAttempt } from '@/lib/login-throttle'
const event={page:'/ru',event:'view' as const,source:'google',target:''}
let dir:string
beforeEach(()=>{dir=mkdtempSync(join(tmpdir(),'sweet-admin-'));vi.stubEnv('ADMIN_DATA_DIR',dir)})
afterEach(()=>{vi.unstubAllEnvs();rmSync(dir,{recursive:true,force:true})})
describe('traffic and login storage',()=>{
 it('rejects private paths, query strings and invalid events',()=>{
   for(const page of ['/admin','/ru?email=private','/ru/cabinet/unknown'])expect(parseTraffic({...event,page})).toBeNull()
   expect(parseTraffic({...event,event:'contact',target:'private'})).toBeNull()
   expect(parseTraffic(event)).toBeNull()
   expect(parseTraffic({...event,event:'contact',target:'whatsapp'})).toEqual({page:'/ru',event:'contact',source:'direct',target:'whatsapp'})
 })
 it('aggregates anonymous views and contacts, excluding bots',()=>{
   const now=Date.parse('2026-12-06T10:00:00Z')
   recordTraffic(event,'Chrome',now-20000)
   recordTraffic(event,'Chrome',now-19000)
   recordTraffic(event,'Mobile',now-10000)
   recordTraffic({...event,event:'contact',target:'whatsapp'},'Chrome',now-5000)
   recordTraffic(event,'Googlebot',now-4000)
   const result=trafficSummary(7,now)
   expect(result).toMatchObject({views:3,contactClicks:1})
   expect(result.trend[result.trend.length - 1]).toEqual({date:'2026-12-06',views:3})
 })
 it('counts document requests only and strips query strings from stored page names',()=>{
   const request=(headers:Record<string,string>)=>new Request('https://example.test/ru?email=private',{headers})
   expect(pageRequestEvent(request({'accept':'text/html','referer':'https://www.google.com/search?q=private'}),'https://example.test')).toEqual(event)
   expect(pageRequestEvent(request({'accept':'text/html','purpose':'prefetch'}),'https://example.test')).toBeNull()
   expect(pageRequestEvent(request({'accept':'text/x-component','rsc':'1'}),'https://example.test')).toBeNull()
 })
 it('migrates old consented events once and drops identifier table',()=>{
   const now=Date.parse('2026-12-06T10:00:00Z')
   withAdminDb(db=>{
     db.exec('CREATE TABLE traffic_events(ts INTEGER,visitor TEXT,session TEXT,page TEXT,event TEXT,source TEXT,target TEXT,device TEXT)')
     db.prepare('INSERT INTO traffic_events VALUES (?,?,?,?,?,?,?,?)').run(now,'private-visitor','private-session','/ru','view','google','','desktop')
   })
   expect(trafficSummary(7,now).views).toBe(1)
   expect(trafficSummary(7,now).views).toBe(1)
   withAdminDb(db=>{
     expect(db.prepare("SELECT name FROM sqlite_master WHERE name='traffic_events'").get()).toBeUndefined()
     expect(db.prepare('PRAGMA table_info(traffic_daily)').all().map(row=>row.name)).toEqual(['day','page','event','source','target','device','count'])
   })
 })
 it('limits login attempts across SQLite connections',()=>{
   const now=Date.parse('2026-12-06T10:00:00Z')
   for(let i=0;i<30;i++)expect(takeLoginAttempt(now)).toBe(true)
   expect(takeLoginAttempt(now)).toBe(false)
   expect(takeLoginAttempt(now+300000)).toBe(true)
 })
})
