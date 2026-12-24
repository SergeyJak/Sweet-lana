import { randomUUID } from 'node:crypto'
import { withAdminDb, adminDataDir } from '@/lib/admin-db'
import { isAdminEnabled } from '@/lib/features'
import { type DatabaseSync } from 'node:sqlite'
import { type Cabinet,type Schedule,type Appointment,type Interval,emptySchedule,parseSchedule,parseIntervals,bookingFields,isDate,minutes,clock,weekday,monthDays,addDays,rigaClock,bookingWindows,validBookingTime,isVisitDuration,PENDING_HOLD_MS } from '@/lib/booking-model'

export class BookingError extends Error{constructor(public status:number,message:string){super(message)}}
const fail=(status:number,message:string):never=>{throw new BookingError(status,message)}
export function bookingAvailable(){return isAdminEnabled()&&Boolean(adminDataDir()&&process.env.ADMIN_USERNAME&&process.env.ADMIN_PASSWORD)}
function init(db:DatabaseSync,now:number){
  db.exec('PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS appointment_settings (cabinet TEXT PRIMARY KEY, config TEXT NOT NULL); CREATE TABLE IF NOT EXISTS appointment_days (cabinet TEXT NOT NULL, day TEXT NOT NULL, intervals TEXT NOT NULL, PRIMARY KEY(cabinet,day)); CREATE TABLE IF NOT EXISTS appointments (id TEXT PRIMARY KEY,cabinet TEXT NOT NULL, date TEXT NOT NULL,start TEXT NOT NULL,end TEXT NOT NULL,name TEXT NOT NULL,phone TEXT NOT NULL,note TEXT NOT NULL,locale TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS appointments_day ON appointments(cabinet,date,status); CREATE INDEX IF NOT EXISTS appointments_status_created ON appointments(status,created); CREATE TABLE IF NOT EXISTS appointment_quota (cabinet TEXT NOT NULL, slot INTEGER NOT NULL, count INTEGER NOT NULL,PRIMARY KEY(cabinet,slot));')
  db.prepare('DELETE FROM appointments WHERE date<?').run(addDays(rigaClock(now).date,-90))
  db.prepare('DELETE FROM appointment_days WHERE day<?').run(addDays(rigaClock(now).date,-90))
  db.prepare('DELETE FROM appointment_quota WHERE slot<?').run(Math.floor(now/600000))
}
function expirePending(db:DatabaseSync,now:number){
  const {date,time}=rigaClock(now)
  db.prepare("UPDATE appointments SET status='expired' WHERE status='pending' AND (created<=? OR date<? OR (date=? AND start<=?))").run(now-PENDING_HOLD_MS,date,date,time)
}
function run<T>(now:number,fn:(db:DatabaseSync)=>T){
  return withAdminDb(db=>{
    init(db,now)
    db.exec('BEGIN IMMEDIATE')
    try{
      expirePending(db,now)
      const result=fn(db)
      db.exec('COMMIT')
      return result
    }catch(e){db.exec('ROLLBACK');throw e}
  })
}
// Run the same retention and pending-expiry rules without any incoming request.
export function cleanupAppointments(now=Date.now()){
  run(now,()=>undefined)
}
function config(db:DatabaseSync,cabinet:Cabinet):Schedule{
  const row=db.prepare('SELECT config FROM appointment_settings WHERE cabinet=?').get(cabinet)
  return row?parseSchedule(JSON.parse(String(row.config)))||emptySchedule():emptySchedule()
}
function override(db:DatabaseSync,cabinet:Cabinet,date:string):Interval[]|null{
  const row=db.prepare('SELECT intervals FROM appointment_days WHERE cabinet=? AND day=?').get(cabinet,date)
  return row?parseIntervals(JSON.parse(String(row.intervals)))||[]:null
}
function dayRows(db:DatabaseSync,cabinet:Cabinet,date:string){
  return db.prepare('SELECT id,cabinet,date,start,end,name,phone,note,locale,status FROM appointments WHERE cabinet=? AND date=? ORDER BY start').all(cabinet,date) as unknown as Appointment[]
}
function busy(db:DatabaseSync,cabinet:Cabinet,date:string,except=''){
  return db.prepare("SELECT start,end FROM appointments WHERE cabinet=? AND date=? AND status IN ('pending','confirmed') AND id!=?").all(cabinet,date,except) as unknown as {start:string;end:string}[]
}
function inHorizon(date:string,now:number){const today=rigaClock(now).date;return date>=today&&date<=addDays(today,60)}
function windows(db:DatabaseSync,cabinet:Cabinet,date:string,s:Schedule,now:number){
  if(!s.enabled||!inHorizon(date,now))return []
  return bookingWindows(override(db,cabinet,date)??s.week[weekday(date)],s.duration,busy(db,cabinet,date)).filter(w=>validBookingTime(date,w.start,w.end,minutes(w.end,true)-minutes(w.start),now+120*60000))
}
export function availability(cabinet:Cabinet,month:string,now=Date.now()){
  return run(now,db=>{
    const s=config(db,cabinet),today=rigaClock(now).date,last=addDays(today,60)
    const days:Record<string,string[]>={}
    const slotDurations:Record<string,Record<string,number>>={}
    if(s.enabled)for(const d of monthDays(month)){
      const times=windows(db,cabinet,d,s,now)
      if(times.length){
        days[d]=times.map(w=>w.start)
        const custom=times.map(w=>[w.start,minutes(w.end,true)-minutes(w.start)] as const).filter(([,n])=>n!==s.duration)
        if(custom.length)slotDurations[d]=Object.fromEntries(custom)
      }
    }
    return {enabled:s.enabled,today,last,duration:s.duration,days,slotDurations}
  })
}
export function bookingAdmin(cabinet:Cabinet,date:string,now=Date.now()){
  return run(now,db=>{
    const s=config(db,cabinet),custom=override(db,cabinet,date)
    const month=monthDays(date.slice(0,7)), counts:Record<string,number>={}
    for(const d of month)counts[d]=busy(db,cabinet,d).length
    const pending=db.prepare("SELECT id,cabinet,date,start,end,name,phone,note,locale,status FROM appointments WHERE cabinet=? AND status='pending' ORDER BY date,start LIMIT 200").all(cabinet) as unknown as Appointment[]
    return {schedule:s,custom,intervals:custom??s.week[weekday(date)],appointments:dayRows(db,cabinet,date),pending,counts,today:rigaClock(now).date}
  })
}
export function saveSchedule(cabinet:Cabinet,value:unknown,now=Date.now()){
  const s=parseSchedule(value);if(!s)fail(400,'invalid_schedule')
  return run(now,db=>{db.prepare('INSERT INTO appointment_settings VALUES (?,?) ON CONFLICT(cabinet) DO UPDATE SET config=excluded.config').run(cabinet,JSON.stringify(s));return s})
}
export function saveScheduleSettings(cabinet:Cabinet,value:unknown,now=Date.now()){
  if(!value||typeof value!=='object'||Array.isArray(value))return fail(400,'invalid_schedule')
  const patch=value as Record<string,unknown>,keys=Object.keys(patch)
  if(!keys.length||keys.some(k=>k!=='enabled'&&k!=='duration'))return fail(400,'invalid_schedule')
  return run(now,db=>{
    const s=parseSchedule({...config(db,cabinet),...patch})
    if(!s)return fail(400,'invalid_schedule')
    db.prepare('INSERT INTO appointment_settings VALUES (?,?) ON CONFLICT(cabinet) DO UPDATE SET config=excluded.config').run(cabinet,JSON.stringify(s))
    return s
  })
}
export function saveDay(cabinet:Cabinet,date:string,value:unknown,now=Date.now()){
  if(!isDate(date)||date<rigaClock(now).date||date>addDays(rigaClock(now).date,366))fail(400,'invalid_date')
  const intervals=value===null?null:parseIntervals(value)
  if(value!==null&&!intervals)fail(400,'invalid_schedule')
  return run(now,db=>{if(intervals===null)db.prepare('DELETE FROM appointment_days WHERE cabinet=? AND day=?').run(cabinet,date);else db.prepare('INSERT INTO appointment_days VALUES (?,?,?) ON CONFLICT(cabinet,day) DO UPDATE SET intervals=excluded.intervals').run(cabinet,date,JSON.stringify(intervals))})
}
export function createAppointment(cabinet:Cabinet,v:Record<string,unknown>,manual=false,now=Date.now()){
  const fields=bookingFields(v),date=v.date,start=v.start
  if(!fields||!isDate(date)||typeof start!=='string'||minutes(start)<0||(!manual&&v.honeypot))return fail(400,'invalid_fields')
  if(!manual&&!isVisitDuration(v.expectedDuration))return fail(400,'invalid_duration')
  if(manual&&v.duration!==undefined&&!isVisitDuration(v.duration))return fail(400,'invalid_duration')
  return run(now,db=>{
    const s=config(db,cabinet)
    if(manual&&(date<rigaClock(now).date||date>addDays(rigaClock(now).date,366)))fail(400,'invalid_date')
    const selected=manual?undefined:windows(db,cabinet,date,s,now).find(w=>w.start===start)
    if(!manual&&!selected)return fail(409,'unavailable')
    const duration=selected?minutes(selected.end,true)-minutes(start):isVisitDuration(v.duration)?v.duration:s.duration
    if(!manual&&v.expectedDuration!==duration)fail(409,'duration_changed')
    const endMinute=minutes(start)+duration
    if(endMinute>1440)fail(400,'invalid_time')
    const end=clock(endMinute)
    if(!validBookingTime(date,start,end,duration,manual?now:now+120*60000))fail(400,'invalid_time')
    if(busy(db,cabinet,date).some(b=>b.start<end&&b.end>start))fail(409,'unavailable')
    if(!manual){
      const slot=Math.floor(now/600000)
      const quota=db.prepare('SELECT count FROM appointment_quota WHERE cabinet=? AND slot=?').get(cabinet,slot)
      const pending=db.prepare("SELECT COUNT(*) AS n FROM appointments WHERE cabinet=? AND phone=? AND status='pending' AND date>=?").get(cabinet,fields.phone,rigaClock(now).date)
      if(Number(quota?.count||0)>=10||Number(pending?.n||0)>=3)fail(429,'too_many')
      db.prepare('INSERT INTO appointment_quota VALUES (?,?,1) ON CONFLICT(cabinet,slot) DO UPDATE SET count=count+1').run(cabinet,slot)
    }
    const id=randomUUID(),status=manual?'confirmed':'pending'
    db.prepare('INSERT INTO appointments VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(id,cabinet,date,start,end,fields.name,fields.phone,fields.note,fields.locale,status,now)
    return {id,status}
  })
}
export function updateAppointment(cabinet:Cabinet,v:Record<string,unknown>,now=Date.now()){
  if(typeof v.id!=='string'||!['confirmed','cancelled','reschedule'].includes(String(v.action)))fail(400,'invalid_action')
  return run(now,db=>{
    const a=db.prepare('SELECT * FROM appointments WHERE cabinet=? AND id=?').get(cabinet,String(v.id)) as unknown as Appointment|undefined
    if(!a||a.status==='cancelled')return fail(404,'not_found')
    if(a.status==='expired')return fail(409,'expired')
    if(v.action==='reschedule'){
      const date=v.date,start=v.start
      if(!isDate(date)||date<rigaClock(now).date||date>addDays(rigaClock(now).date,366)||typeof start!=='string'||minutes(start)<0)return fail(400,'invalid_fields')
      const endMinute=minutes(start)+minutes(a.end,true)-minutes(a.start)
      if(endMinute>1440)fail(400,'invalid_time')
      const end=clock(endMinute)
      if(!validBookingTime(date,start,end,endMinute-minutes(start),now))fail(400,'invalid_time')
      if(busy(db,cabinet,date,a.id).some(b=>b.start<end&&b.end>start))fail(409,'unavailable')
      db.prepare('UPDATE appointments SET date=?,start=?,end=? WHERE id=?').run(date,start,end,a.id)
    }else db.prepare('UPDATE appointments SET status=? WHERE id=?').run(String(v.action),a.id)
  })
}
