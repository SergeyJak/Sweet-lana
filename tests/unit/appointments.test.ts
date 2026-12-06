import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {emptySchedule,weekday,parseIntervals,rigaInstant,validBookingTime} from '@/lib/booking-model'
import {availability,saveSchedule,saveDay,createAppointment,bookingAdmin,updateAppointment} from '@/lib/appointments'
const now=Date.parse('2026-12-06T08:00:00Z'),date='2026-12-07'
let dir:string
beforeEach(()=>{dir=mkdtempSync(join(tmpdir(),'booking-'));vi.stubEnv('ADMIN_DATA_DIR',dir)})
afterEach(()=>{vi.unstubAllEnvs();rmSync(dir,{recursive:true,force:true})})
function setup(c:'imanta'|'center'){const s=emptySchedule();s.enabled=true;s.week[weekday(date)]=[{start:'09:00',end:'12:00'},{start:'13:00',end:'15:00'}];saveSchedule(c,s,now)}
const request={date,start:'09:00',name:'Client',phone:'+37120000000',note:'',locale:'en'}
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
