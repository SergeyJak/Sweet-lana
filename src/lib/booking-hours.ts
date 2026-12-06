import {candidateSlots,clock,minutes,type Interval} from './booking-model'

export const DEFAULT_HOURS:Interval={start:'09:00',end:'18:00'}
export const SLOT_STEP=15
export function occupiedSlots(intervals:Interval[],duration:number){
  return candidateSlots(intervals,duration,[]).map(t=>minutes(t)).sort((a,b)=>a-b)
}
export function fitsSlot(start:number,duration:number,others:number[],busy:Interval[]=[]){
  const end=start+duration
  return Number.isInteger(start)&&start>=0&&end<=1440
    && !others.some(t=>t<end&&t+duration>start)
    && !busy.some(t=>minutes(t.start)<end&&minutes(t.end,true)>start)
}
export function hoursFromSlots(starts:number[],duration:number):Interval[]{
  const out:Interval[]=[]
  for(const start of [...new Set(starts)].sort((a,b)=>a-b)){
    const prev=out[out.length-1],end=clock(start+duration)
    if(prev?.end===clock(start))prev.end=end
    else out.push({start:clock(start),end})
  }
  return out
}
export function choicesAround(start:number,duration:number){
  const base=Math.floor(start/SLOT_STEP)*SLOT_STEP
  const nearby=[base-30,base-15,start,base+15,base+30]
  return [...new Set(nearby)].sort((a,b)=>a-b).filter(t=>t>=0&&t+duration<=1440)
}
