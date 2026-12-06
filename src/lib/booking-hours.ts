import {bookingWindows,clock,isVisitDuration,minutes,type Interval} from './booking-model'

export const DEFAULT_HOURS:Interval={start:'09:00',end:'18:00'}
export const SLOT_STEP=15
export type HourSlot={start:number;end:number}
export function toHourSlots(intervals:Interval[],duration:number):HourSlot[]{
  return bookingWindows(intervals,duration).map(w=>({start:minutes(w.start),end:minutes(w.end,true)})).sort((a,b)=>a.start-b.start)
}
export function fromHourSlots(slots:HourSlot[]):Interval[]{
  return [...slots].sort((a,b)=>a.start-b.start).map(s=>({start:clock(s.start),end:clock(s.end),fixed:true}))
}
export function sameSlot(a:HourSlot,b:HourSlot){return a.start===b.start&&a.end===b.end}
export function overlaps(a:HourSlot,b:HourSlot){return a.start<b.end&&a.end>b.start}
export function canPlace(slot:HourSlot,reserved:Interval[]=[]){
  return Number.isInteger(slot.start)&&slot.start>=0&&slot.end<=1440&&isVisitDuration(slot.end-slot.start)&&
    !reserved.some(r=>overlaps(slot,{start:minutes(r.start),end:minutes(r.end,true)}))
}
export function remainder(slot:HourSlot,cover:HourSlot):HourSlot[]{
  if(!overlaps(slot,cover))return [slot]
  return [{start:slot.start,end:cover.start},{start:cover.end,end:slot.end}]
    .filter(x=>x.end-x.start>=SLOT_STEP)
}
export function replaceSlot(slots:HourSlot[],before:HourSlot,after:HourSlot,reserved:Interval[]=[]):HourSlot[]|null{
  if(!slots.some(s=>sameSlot(s,before))||!canPlace(after,reserved))return null
  return [...slots.filter(s=>!sameSlot(s,before)).flatMap(s=>remainder(s,after)),after].sort((a,b)=>a.start-b.start)
}
export function choicesAround(start:number,duration:number){
  const base=Math.floor(start/SLOT_STEP)*SLOT_STEP
  const nearby=[base-30,base-15,start,base+15,base+30]
  return [...new Set(nearby)].sort((a,b)=>a-b).filter(t=>t>=0&&t+duration<=1440)
}
