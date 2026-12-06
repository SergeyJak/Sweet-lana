import {describe,expect,it} from 'vitest'
import {candidateSlots,parseIntervals} from '@/lib/booking-model'
import {DEFAULT_HOURS,choicesAround,fitsSlot,hoursFromSlots,occupiedSlots} from '@/lib/booking-hours'

describe('hour-by-hour schedule',()=>{
  it('opens the day in one operation without changing the existing slot-grid rules',()=>{
    const full=occupiedSlots([DEFAULT_HOURS],60)
    expect(full).toHaveLength(9)
    expect(full[0]).toBe(9*60)
    expect(full[full.length-1]).toBe(17*60)
    expect(hoursFromSlots(full,60)).toEqual([DEFAULT_HOURS])
    expect(occupiedSlots([{start:'10:15',end:'16:00'}],90)).toEqual([615,705,795])
  })
  it('makes a break, moves only the chosen slot, and keeps its exact start through persistence',()=>{
    const starts=occupiedSlots([DEFAULT_HOURS],60).filter(t=>t!==12*60&&t!==13*60)
    expect(fitsSlot(765,60,starts)).toBe(true)
    const result=hoursFromSlots([...starts,765],60)
    expect(result).toEqual([{start:'09:00',end:'12:00'},{start:'12:45',end:'13:45'},{start:'14:00',end:'18:00'}])
    expect(candidateSlots(result,60,[])).toEqual(['09:00','10:00','11:00','12:45','14:00','15:00','16:00','17:00'])
  })
  it('blocks occupied time and allows exact touching, not overlap',()=>{
    const booked=[{start:'12:30',end:'13:30'}]
    expect(fitsSlot(765,60,[],booked)).toBe(false)
    expect(fitsSlot(795,60,[840])).toBe(false)
    expect(fitsSlot(780,60,[840])).toBe(true)
    expect(choicesAround(780,60)).toContain(765)
  })
  it('accepts more than eight separated windows and 24:00',()=>{
    const windows=hoursFromSlots(Array.from({length:48},(_,i)=>i*30+15),15)
    expect(windows[windows.length-1]?.end).toBe('24:00')
    expect(parseIntervals(windows)).toHaveLength(48)
  })
})
