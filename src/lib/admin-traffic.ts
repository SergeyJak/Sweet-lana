import { adminDataDir, withAdminDb } from '@/lib/admin-db'
import { SERVICE_PATHS } from '@/content/services'
import { DEVICES } from '@/content/devices'
import type { DatabaseSync } from 'node:sqlite'

export const RETENTION_DAYS=90
const dayMs=86400000
const pages=new Set(['lv','ru','en'].flatMap(l=>['','/certificates','/gallery','/cabinet/imanta','/cabinet/center',...DEVICES.map(d=>'/cabinet/center/device/'+d.slug),...SERVICE_PATHS].map(p=>'/'+l+p)))
const sources=new Set(['direct','internal','google','bing','facebook','instagram','other'])
const targets=new Set(['whatsapp','instagram','tel','maps','email'])
const devices=new Set(['mobile','tablet','desktop'])
export type TrafficInput={page:string;event:'view'|'contact';source:string;target:string}
export function trafficEnabled(){return process.env.ENABLE_VISITOR_ANALYTICS==='true'&&Boolean(adminDataDir())}
export function publicPage(value:unknown){
  if(typeof value!=='string')return null
  const path=value.replace(/\/$/,'')
  return pages.has(path)?path:null
}
export function parseTraffic(value:unknown):TrafficInput|null{
  if(!value||typeof value!=='object')return null
  const v=value as Record<string,unknown>,page=publicPage(v.page)
  if(!page||v.event!=='contact'||!targets.has(String(v.target)))return null
  return {page,event:'contact',source:'direct',target:String(v.target)}
}
export function classifySource(referrer:string|null,siteOrigin:string){
  try{
    const url=new URL(referrer||'')
    if(!['http:','https:'].includes(url.protocol))return 'direct'
    if(url.origin===siteOrigin)return 'internal'
    const host=url.hostname.toLowerCase()
    if(/(^|\.)google\.[a-z.]+$/.test(host))return 'google'
    if(/(^|\.)bing\.com$/.test(host))return 'bing'
    if(/(^|\.)facebook\.com$/.test(host))return 'facebook'
    if(/(^|\.)instagram\.com$/.test(host))return 'instagram'
    return 'other'
  }catch{return 'direct'}
}
export function rigaDate(timestamp:number){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Riga',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(timestamp))
  const get=(type:string)=>parts.find(p=>p.type===type)?.value
  return get('year')+'-'+get('month')+'-'+get('day')
}
function dateOffset(now:number,offset:number){return new Date(Date.parse(rigaDate(now)+'T12:00:00Z')+offset*dayMs).toISOString().slice(0,10)}
function init(db:DatabaseSync,now:number){
  db.exec('CREATE TABLE IF NOT EXISTS traffic_daily (day TEXT NOT NULL,page TEXT NOT NULL,event TEXT NOT NULL,source TEXT NOT NULL,target TEXT NOT NULL,device TEXT NOT NULL,count INTEGER NOT NULL,PRIMARY KEY(day,page,event,source,target,device)); CREATE TABLE IF NOT EXISTS traffic_minute (slot INTEGER PRIMARY KEY,count INTEGER NOT NULL);')
  db.exec('PRAGMA secure_delete=ON; BEGIN IMMEDIATE')
  try{
    if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='traffic_events'").get()){
      const old=db.prepare('SELECT ts,page,event,source,target,device FROM traffic_events WHERE ts>=? AND ts<=?').all(now-RETENTION_DAYS*dayMs,now)
      const add=db.prepare('INSERT INTO traffic_daily(day,page,event,source,target,device,count) VALUES (?,?,?,?,?,?,1) ON CONFLICT(day,page,event,source,target,device) DO UPDATE SET count=count+1')
      for(const row of old){
        const page=publicPage(row.page),event=String(row.event)
        if(!page||!['view','contact'].includes(event))continue
        const target=event==='contact'&&targets.has(String(row.target))?String(row.target):''
        if(event==='contact'&&!target)continue
        add.run(rigaDate(Number(row.ts)),page,event,event==='view'&&sources.has(String(row.source))?String(row.source):'direct',target,devices.has(String(row.device))?String(row.device):'desktop')
      }
      db.exec('DROP TABLE traffic_events')
    }
    db.prepare('DELETE FROM traffic_daily WHERE day<?').run(dateOffset(now,1-RETENTION_DAYS))
    db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
}
export function recordTraffic(input:TrafficInput,ua:string,now=Date.now()){
  const page=publicPage(input.page)
  if(!page||!ua||/bot|crawler|spider|headless|preview|lighthouse/i.test(ua))return
  const device=/ipad|tablet/i.test(ua)?'tablet':/mobile|android|iphone/i.test(ua)?'mobile':'desktop'
  const source=input.event==='view'&&sources.has(input.source)?input.source:'direct'
  const target=input.event==='contact'&&targets.has(input.target)?input.target:''
  if(input.event!=='view'&&(input.event!=='contact'||!target))return
  withAdminDb(db=>{
    init(db,now)
    db.exec('BEGIN IMMEDIATE')
    try{
      const slot=Math.floor(now/60000)
      db.prepare('DELETE FROM traffic_minute WHERE slot<?').run(slot)
      const recent=db.prepare('SELECT count FROM traffic_minute WHERE slot=?').get(slot)
      if(Number(recent?.count||0)<300){
        db.prepare('INSERT INTO traffic_minute(slot,count) VALUES (?,1) ON CONFLICT(slot) DO UPDATE SET count=count+1').run(slot)
        db.prepare('INSERT INTO traffic_daily(day,page,event,source,target,device,count) VALUES (?,?,?,?,?,?,1) ON CONFLICT(day,page,event,source,target,device) DO UPDATE SET count=count+1').run(rigaDate(now),page,input.event,source,target,device)
      }
      db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
  })
}
export function pageRequestEvent(request:Request,siteOrigin:string):TrafficInput|null{
  const path=publicPage(new URL(request.url).pathname),h=request.headers
  if(!path||request.method!=='GET'||h.has('next-router-prefetch')||h.has('next-router-segment-prefetch')||/prefetch|prerender/i.test((h.get('purpose')||'')+' '+(h.get('sec-purpose')||'')))return null
  if(h.get('sec-fetch-dest')!=='document'&&!h.get('accept')?.includes('text/html'))return null
  if(h.has('rsc')||h.get('sec-fetch-mode')==='cors')return null
  return {page:path,event:'view',source:classifySource(h.get('referer'),siteOrigin),target:''}
}
export function trafficSummary(days:number,now=Date.now()){
  const period=[7,14,30,90].includes(days)?days:30
  return withAdminDb(db=>{
    init(db,now)
    const trend=Array.from({length:period},(_,i)=>({date:dateOffset(now,i+1-period),views:0}))
    const dates=new Map(trend.map(t=>[t.date,t]))
    const rows=db.prepare('SELECT day,page,event,source,target,device,count FROM traffic_daily WHERE day>=? AND day<=?').all(trend[0].date,rigaDate(now))
    const pageCounts=new Map<string,number>(),sourceCounts=new Map<string,number>(),deviceCounts=new Map<string,number>(),contacts=new Map<string,number>()
    let views=0,clicks=0
    const bump=(m:Map<string,number>,k:string,n:number)=>m.set(k,(m.get(k)||0)+n)
    for(const row of rows){
      const count=Number(row.count)
      if(row.event==='view'){views+=count;dates.get(String(row.day))!.views+=count;bump(pageCounts,String(row.page),count);bump(sourceCounts,String(row.source),count);bump(deviceCounts,String(row.device),count)}
      else{clicks+=count;bump(contacts,String(row.target),count)}
    }
    const sorted=(m:Map<string,number>)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,15).map(([name,count])=>({name,count}))
    return {period,views,contactClicks:clicks,trend,pages:sorted(pageCounts),sources:sorted(sourceCounts),devices:sorted(deviceCounts),contacts:sorted(contacts),retentionDays:RETENTION_DAYS}
  })
}
export type TrafficSummary=ReturnType<typeof trafficSummary>
