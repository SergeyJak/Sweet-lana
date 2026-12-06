import {describe,expect,it} from 'vitest'
import {bookingWindows,candidateSlots,parseIntervals} from '@/lib/booking-model'
import {DEFAULT_HOURS,choicesAround,toHourSlots,fromHourSlots,replaceSlot} from '@/lib/booking-hours'

describe('hour-by-hour schedule',()=>{
  it('opens the day in one operation without changing the existing slot-grid rules',()=>{
    const full=toHourSlots([DEFAULT_HOURS],60)
    expect(full).toHaveLength(9)
    expect(full[0].start).toBe(9*60)
    expect(full[full.length-1].end).toBe(18*60)
    expect(candidateSlots(fromHourSlots(full),90,[])).toEqual(candidateSlots([DEFAULT_HOURS],60,[]))
    expect(toHourSlots([{start:'10:15',end:'16:00'}],90).map(s=>s.start)).toEqual([615,705,795])
  })
  it('removes covered slots and keeps the remaining 15 minutes intact',()=>{
    const full=toHourSlots([DEFAULT_HOURS],60)
    const result=replaceSlot(full,full[2],{start:11*60+45,end:14*60+45})!
    expect(result).toEqual([{start:540,end:600},{start:600,end:660},{start:705,end:885},{start:885,end:900},{start:900,end:960},{start:960,end:1020},{start:1020,end:1080}])
    const stored=parseIntervals(fromHourSlots(result))!
    expect(bookingWindows(stored,60)).toContainEqual({start:'14:45',end:'15:00'})
    expect(bookingWindows(stored,60)).toContainEqual({start:'11:45',end:'14:45'})
  })
  it('blocks existing appointments but not neighboring offered windows',()=>{
    const full=toHourSlots([DEFAULT_HOURS],60)
    const booked=[{start:'12:30',end:'13:30'}]
    expect(replaceSlot(full,full[3],{start:765,end:825},booked)).toBeNull()
    expect(replaceSlot(full,full[3],{start:765,end:825})).not.toBeNull()
    expect(choicesAround(780,60)).toContain(765)
  })
  it('accepts many separated windows and 24:00',()=>{
    const windows=fromHourSlots(Array.from({length:48},(_,i)=>({start:i*30+15,end:i*30+30})))
    expect(windows[windows.length-1].end).toBe('24:00')
    expect(parseIntervals(windows)).toHaveLength(48)
    expect(parseIntervals([{start:'15:00',end:'15:05',fixed:true}])).toBeNull()
  })
})
