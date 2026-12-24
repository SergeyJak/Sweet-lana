import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {emptySchedule,weekday,parseIntervals,rigaInstant,validBookingTime,PENDING_HOLD_MS,adminDateForMonth} from '@/lib/booking-model'
import {withAdminDb} from '@/lib/admin-db'
import {cleanupAppointments,availability,saveSchedule,saveScheduleSettings,saveDay,createAppointment,bookingAdmin,updateAppointment} from '@/lib/appointments'
const now=Date.parse('2026-12-06T08:00:00Z'),date='2026-12-07'
let dir:string
beforeEach(()=>{dir=mkdtempSync(join(tmpdir(),'booking-'));vi.stubEnv('ADMIN_DATA_DIR',dir)})
afterEach(()=>{vi.unstubAllEnvs();rmSync(dir,{recursive:true,force:true})})
function setup(c:'imanta'|'center'){const s=emptySchedule();s.enabled=true;s.week[weekday(date)]=[{start:'09:00',end:'12:00'},{start:'13:00',end:'15:00'}];saveSchedule(c,s,now)}
const request={date,start:'09:00',name:'Client',phone:'+37120000000',note:'',locale:'en',expectedDuration:60}
describe('booking calendar',()=>{
 it('starts disabled and exposes only configured days and full slots',()=>{
   expect(availability('imanta','2026-12',now).enabled).toBe(false)
   setup('imanta')
   expect(availability('imanta','2026-12',now).days[date]).toEqual(['09:00','10:00','11:00','13:00','14:00'])
   expect(availability('center','2026-12',now).days).toEqual({})
   saveDay('imanta',date,[],now)
   expect(availability('imanta','2026-12',now).days[date]).toBeUndefined()
   saveDay('imanta',date,null,now)
   expect(availability('imanta','2026-12',now).days[date]).toHaveLength(5)
 })
 it('reserves pending slots, prevents duplicates per cabinet, and releases on cancellation',()=>{
   setup('imanta');setup('center')
   const a=createAppointment('imanta',request,false,now)
   expect(a.status).toBe('pending')
   expect(()=>createAppointment('imanta',request,false,now)).toThrow('unavailable')
   expect(createAppointment('center',request,false,now).status).toBe('pending')
   expect(availability('imanta','2026-12',now).days[date]).not.toContain('09:00')
   updateAppointment('imanta',{id:a.id,action:'confirmed'},now)
   expect(bookingAdmin('imanta',date,now).appointments[0].status).toBe('confirmed')
   updateAppointment('imanta',{id:a.id,action:'cancelled'},now)
   expect(availability('imanta','2026-12',now).days[date]).toContain('09:00')
 })
 it('keeps existing booking duration when schedule duration changes and blocks overlapping times',()=>{
   setup('imanta')
   const a=createAppointment('imanta',request,true,now)
   const s=bookingAdmin('imanta',date,now).schedule;s.duration=30;saveSchedule('imanta',s,now)
   expect(availability('imanta','2026-12',now).days[date]).not.toContain('09:30')
   updateAppointment('imanta',{id:a.id,action:'reschedule',date,start:'10:00'},now)
   expect(bookingAdmin('imanta',date,now).appointments[0].end).toBe('11:00')
   expect(availability('imanta','2026-12',now).days[date]).toContain('09:00')
 })
 it('requires the duration the customer saw and rejects a stale form without reserving the slot',()=>{
   setup('imanta')
   const schedule=bookingAdmin('imanta',date,now).schedule
   saveSchedule('imanta',{...schedule,duration:90},now)
   expect(()=>createAppointment('imanta',request,false,now)).toThrow('duration_changed')
   expect(()=>createAppointment('imanta',{...request,expectedDuration:undefined},false,now)).toThrow('invalid_duration')
   expect(bookingAdmin('imanta',date,now).appointments).toEqual([])
   expect(createAppointment('imanta',{...request,expectedDuration:90},false,now).status).toBe('pending')
   expect(bookingAdmin('imanta',date,now).appointments[0].end).toBe('10:30')
 })
 it('releases pending holds at 24 hours, never releases a confirmed appointment, and prevents confirming an expired request',()=>{
   setup('imanta')
   const later='2026-12-14'
   const first=createAppointment('imanta',{...request,date:later},false,now)
   const second=createAppointment('imanta',{...request,date:later,start:'10:00'},false,now)
   updateAppointment('imanta',{id:second.id,action:'confirmed'},now)
   expect(availability('imanta','2026-12',now+PENDING_HOLD_MS-1).days[later]).not.toContain('09:00')
   expect(()=>updateAppointment('imanta',{id:first.id,action:'confirmed'},now+PENDING_HOLD_MS)).toThrow('expired')
   expect(availability('imanta','2026-12',now+PENDING_HOLD_MS).days[later]).toContain('09:00')
   expect(availability('imanta','2026-12',now+PENDING_HOLD_MS).days[later]).not.toContain('10:00')
   const day=bookingAdmin('imanta',later,now+PENDING_HOLD_MS)
   expect(day.appointments.find(a=>a.id===first.id)?.status).toBe('expired')
   expect(day.pending).toEqual([])
   expect(day.counts[later]).toBe(1)
   expect(createAppointment('imanta',{...request,date:later},false,now+PENDING_HOLD_MS).status).toBe('pending')
 })
 it('expires a pending request when the visit starts even if fewer than 24 hours have elapsed',()=>{
   setup('imanta')
   const created=Date.parse('2026-12-07T04:30:00Z')
   createAppointment('imanta',request,false,created)
   const startsAt=Date.parse('2026-12-07T07:00:00Z')
   expect(bookingAdmin('imanta',date,startsAt-1).pending).toHaveLength(1)
   expect(bookingAdmin('imanta',date,startsAt).appointments[0].status).toBe('expired')
 })
 it('clamps the admin calendar to the first accessible date in the earliest month',()=>{
   expect(adminDateForMonth('2026-09','2026-12-06')).toBe('2026-09-07')
   expect(adminDateForMonth('2026-12','2026-12-06')).toBe('2026-12-06')
   expect(adminDateForMonth('2027-01','2026-12-06')).toBe('2027-01-01')
 })
 it('publishes the true duration for a three-hour appointment and the leftover 15 minutes',()=>{
   setup('imanta')
   saveDay('imanta',date,[
     {start:'11:45',end:'14:45',fixed:true},
     {start:'14:45',end:'15:00',fixed:true},
     {start:'15:00',end:'16:00',fixed:true},
   ],now)
   const result=availability('imanta','2026-12',now)
   expect(result.days[date]).toEqual(['11:45','14:45','15:00'])
   expect(result.slotDurations[date]).toEqual({'11:45':180,'14:45':15})
   expect(()=>createAppointment('imanta',{...request,start:'11:45'},false,now)).toThrow('duration_changed')
   createAppointment('imanta',{...request,start:'11:45',expectedDuration:180},false,now)
   createAppointment('imanta',{...request,start:'14:45',expectedDuration:15},false,now)
   expect(bookingAdmin('imanta',date,now).appointments.map(a=>[a.start,a.end])).toEqual([['11:45','14:45'],['14:45','15:00']])
 })
 it('allows a single three-hour manual booking while enforcing overlap',()=>{
   setup('imanta')
   createAppointment('imanta',{...request,duration:180},true,now)
   expect(bookingAdmin('imanta',date,now).appointments[0].end).toBe('12:00')
   expect(()=>createAppointment('imanta',{...request,start:'10:00'},true,now)).toThrow('unavailable')
 })
 it('enforces exact lead time and rejects ambiguous or nonexistent Riga DST times',()=>{
   expect(rigaInstant('2027-03-28','03:30')).toBeNull()
   expect(rigaInstant('2027-10-31','03:30')).toBeNull()
   expect(validBookingTime('2026-12-07','09:00','10:00',60,Date.parse('2026-12-07T07:00:01Z'))).toBe(false)
   expect(validBookingTime('2026-12-07','09:00','10:00',60,Date.parse('2026-12-07T07:00:00Z'))).toBe(true)
 })
 it('rejects overlapping shifts, invalid phone and past or too distant public bookings',()=>{
   setup('imanta')
   expect(parseIntervals([{start:'09:00',end:'12:00'},{start:'11:00',end:'13:00'}])).toBeNull()
   expect(()=>createAppointment('imanta',{...request,phone:'invalid'},false,now)).toThrow('invalid_fields')
   expect(()=>createAppointment('imanta',{...request,date:'2026-12-01'},false,now)).toThrow('unavailable')
   expect(()=>createAppointment('imanta',{...request,date:'2027-03-01'},false,now)).toThrow('unavailable')
 })
})

it('patches cabinet settings without removing weekly or date-specific hours',()=>{
  setup('imanta')
  setup('center')
  const original=bookingAdmin('imanta',date,now).schedule
  saveDay('imanta',date,[{start:'10:00',end:'11:00',fixed:true}],now)
  saveScheduleSettings('imanta',{enabled:false},now)
  saveScheduleSettings('imanta',{duration:90},now)
  expect(bookingAdmin('imanta',date,now)).toMatchObject({
    schedule:{enabled:false,duration:90,week:original.week},
    custom:[{start:'10:00',end:'11:00',fixed:true}],
  })
  expect(bookingAdmin('center',date,now).schedule).toEqual(original)
  expect(()=>saveScheduleSettings('imanta',{week:[]},now)).toThrow('invalid_schedule')
})

it('cleans stored appointments without any booking request, preserving the 90-day boundary and future visits',()=>{
  setup('imanta')
  withAdminDb(db=>{
    const insert=db.prepare('INSERT INTO appointments VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    for(const [id,day,status] of [
      ['old','2026-09-06','confirmed'],
      ['boundary','2026-09-07','cancelled'],
      ['future','2026-12-07','confirmed'],
      ['pending','2026-12-08','pending'],
    ]) insert.run(id,'imanta',day,'09:00','10:00','Test','+37120000000','','en',status,now-PENDING_HOLD_MS)
  })
  cleanupAppointments(now)
  cleanupAppointments(now)
  const rows=withAdminDb(db=>db.prepare('SELECT id,status FROM appointments ORDER BY id').all())
  expect(rows).toEqual([
    {id:'boundary',status:'cancelled'},
    {id:'future',status:'confirmed'},
    {id:'pending',status:'expired'},
  ])
})
