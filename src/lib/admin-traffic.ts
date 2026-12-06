import { adminDataDir, withAdminDb } from '@/lib/admin-db'

export const RETENTION_DAYS = 90
const dayMs = 86400000
const maxEvents = 30000
const idPattern = /^[a-f0-9-]{36}$/i
const pagePattern = /^\/(lv|ru|en)(?:\/(?:certificates|gallery|cabinet\/(?:imanta|center)(?:\/device\/[a-z0-9-]{1,60})?))?\/?$/
const sourceNames = new Set(['direct','google','bing','facebook','instagram','other'])
export type TrafficInput = { visitor: string; session: string; page: string; event: 'view' | 'contact'; source: string; target: string }
export function trafficEnabled() { return process.env.ENABLE_VISITOR_ANALYTICS === 'true' && Boolean(adminDataDir()) }
export function parseTraffic(value: unknown): TrafficInput | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  if (typeof v.visitor !== 'string' || typeof v.session !== 'string' || !idPattern.test(v.visitor) || !idPattern.test(v.session) || typeof v.page !== 'string' || !pagePattern.test(v.page) || (v.event !== 'view' && v.event !== 'contact')) return null
  const target = v.event === 'contact' && ['whatsapp','instagram','tel','maps','email'].includes(String(v.target)) ? String(v.target) : ''
  if (v.event === 'contact' && !target) return null
  return { visitor:v.visitor, session:v.session, page:v.page.replace(/\/$/, ''), event:v.event, source:sourceNames.has(String(v.source)) ? String(v.source) : 'other', target }
}
function init(db: import('node:sqlite').DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS traffic_events (
    id INTEGER PRIMARY KEY, ts INTEGER NOT NULL, visitor TEXT NOT NULL, session TEXT NOT NULL,
    page TEXT NOT NULL, event TEXT NOT NULL, source TEXT NOT NULL, target TEXT NOT NULL, device TEXT NOT NULL
  ); CREATE INDEX IF NOT EXISTS traffic_ts ON traffic_events(ts);`)
}
export function recordTraffic(input: TrafficInput, ua: string, now = Date.now()) {
  if (!ua || /bot|crawler|spider|headless|preview/i.test(ua)) return
  const device = /ipad|tablet/i.test(ua) ? 'tablet' : /mobile|android|iphone/i.test(ua) ? 'mobile' : 'desktop'
  withAdminDb(db => {
    init(db)
    db.exec('BEGIN IMMEDIATE')
    try {
      db.prepare('DELETE FROM traffic_events WHERE ts < ?').run(now - RETENTION_DAYS * dayMs)
      const recent = db.prepare('SELECT COUNT(*) AS n FROM traffic_events WHERE ts >= ?').get(now - 60000)
      if (Number(recent?.n) < 300) {
        const duplicate = db.prepare('SELECT 1 FROM traffic_events WHERE session=? AND page=? AND event=? AND target=? AND ts>=? LIMIT 1').get(input.session,input.page,input.event,input.target,now-3000)
        if (!duplicate) db.prepare('INSERT INTO traffic_events(ts,visitor,session,page,event,source,target,device) VALUES (?,?,?,?,?,?,?,?)').run(now,input.visitor,input.session,input.page,input.event,input.source,input.target,device)
        db.prepare('DELETE FROM traffic_events WHERE id <= COALESCE((SELECT id FROM traffic_events ORDER BY id DESC LIMIT 1 OFFSET ?),0)').run(maxEvents)
      }
      db.exec('COMMIT')
    } catch (e) { db.exec('ROLLBACK'); throw e }
  })
}
export function rigaDate(timestamp: number) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone:'Europe/Riga', year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(new Date(timestamp))
  const get = (type: string) => parts.find(p => p.type === type)?.value
  return get('year')+'-'+get('month')+'-'+get('day')
}
export function trafficSummary(days: number, now = Date.now()) {
  const period = [7,14,30,90].includes(days) ? days : 30
  return withAdminDb(db => {
    init(db)
    db.prepare('DELETE FROM traffic_events WHERE ts < ?').run(now - RETENTION_DAYS * dayMs)
    const today = rigaDate(now)
    const dateAt = (offset: number) => new Date(Date.parse(today+'T12:00:00Z') + offset*dayMs).toISOString().slice(0,10)
    const first = dateAt(1-period)
    const rows = db.prepare('SELECT ts,visitor,session,page,event,source,target,device FROM traffic_events WHERE ts>=? AND ts<=? ORDER BY ts').all(now-(period+1)*dayMs,now) as unknown as (TrafficInput & {ts:number;device:string})[]
    const trend = Array.from({length:period},(_,i)=>({date:dateAt(i+1-period),views:0}))
    const dates = new Map(trend.map(t=>[t.date,t]))
    const visitors = new Set<string>(), sessions = new Set<string>(), visitorSessions = new Map<string,Set<string>>()
    const pages = new Map<string,number>(), sources = new Map<string,number>(), devices = new Map<string,number>(), contacts = new Map<string,number>()
    let views=0, clicks=0
    const bump = (m:Map<string,number>,k:string)=>m.set(k,(m.get(k)||0)+1)
    for (const row of rows) {
      const date=rigaDate(row.ts)
      if(date<first || date>today) continue
      if(row.event==='view') {
        visitors.add(row.visitor);sessions.add(row.session)
        const seen=visitorSessions.get(row.visitor)||new Set<string>();seen.add(row.session);visitorSessions.set(row.visitor,seen)
        views++; dates.get(date)!.views++; bump(pages,row.page);bump(sources,row.source);bump(devices,row.device)
      } else { clicks++;bump(contacts,row.target) }
    }
    const sorted=(m:Map<string,number>)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,15).map(([name,count])=>({name,count}))
    return {period,uniqueVisitors:visitors.size,sessions:sessions.size,views,returningVisitors:[...visitorSessions.values()].filter(s=>s.size>1).length,contactClicks:clicks,trend,pages:sorted(pages),sources:sorted(sources),devices:sorted(devices),contacts:sorted(contacts),retentionDays:RETENTION_DAYS}
  })
}
export type TrafficSummary = ReturnType<typeof trafficSummary>
