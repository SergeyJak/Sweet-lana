export type Cabinet='imanta'|'center'
export type Interval={start:string;end:string;fixed?:true}
export type Schedule={enabled:boolean;duration:number;week:Interval[][]}
export type Appointment={id:string;cabinet:Cabinet;date:string;start:string;end:string;name:string;phone:string;note:string;locale:string;status:'pending'|'confirmed'|'cancelled'|'expired'}
export const PENDING_HOLD_MS=24*60*60*1000
export function isVisitDuration(value:unknown):value is number{
  return typeof value==='number'&&Number.isInteger(value)&&value>=15&&value<=480
}
export function isBookingDuration(value:unknown):value is number{
  return typeof value==='number'&&Number.isInteger(value)&&value>=15&&value<=240&&value%15===0
}
export function adminDateForMonth(month:string,today:string){
  const firstAllowed=addDays(today,-90)
  if(month===today.slice(0,7))return today
  if(month===firstAllowed.slice(0,7))return firstAllowed
  return month+'-01'
}
export const emptySchedule=():Schedule=>({enabled:false,duration:60,week:Array.from({length:7},()=>[])})
export const isCabinet=(v:unknown):v is Cabinet=>v==='imanta'||v==='center'
export function isDate(v:unknown):v is string{
  if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false
  const d=new Date(v+'T12:00:00Z')
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v
}
export function addDays(date:string,n:number){return new Date(Date.parse(date+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)}
export function weekday(date:string){return (new Date(date+'T12:00:00Z').getUTCDay()+6)%7}
export function monthDays(month:string){
  const first=month+'-01'
  if(!isDate(first))return []
  const result:string[]=[]
  for(let d=first;d.startsWith(month);d=addDays(d,1))result.push(d)
  return result
}
export function moveMonth(month:string,n:number){const d=new Date(month+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7)}
const rigaFormatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Riga',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
export function rigaClock(now=Date.now()){
  const parts=rigaFormatter.formatToParts(new Date(now))
  const p=(s:string)=>parts.find(x=>x.type===s)!.value
  return {date:p('year')+'-'+p('month')+'-'+p('day'),time:p('hour')+':'+p('minute')}
}
export function minutes(v:unknown,allowEnd=false){
  if(typeof v!=='string'||!(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)||allowEnd&&v==='24:00'))return -1
  const [h,m]=v.split(':').map(Number);return h*60+m
}
export function clock(n:number){return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
export function parseIntervals(value:unknown):Interval[]|null{
  if(!Array.isArray(value)||value.length>96)return null
  const out:Interval[]=[]
  for(const item of value){
    if(!item||typeof item!=='object'||minutes(item.start)<0||minutes(item.end,true)<=minutes(item.start))return null
    if(item.fixed!==undefined&&(item.fixed!==true||!isVisitDuration(minutes(item.end,true)-minutes(item.start))))return null
    out.push(item.fixed===true?{start:item.start,end:item.end,fixed:true}:{start:item.start,end:item.end})
  }
  out.sort((a,b)=>a.start.localeCompare(b.start))
  return out.some((v,i)=>i>0&&out[i-1].end>v.start)?null:out
}
export function parseSchedule(value:unknown):Schedule|null{
  if(!value||typeof value!=='object')return null
  const v=value as Record<string,unknown>
  if(typeof v.enabled!=='boolean'||!isBookingDuration(v.duration)||!Array.isArray(v.week)||v.week.length!==7)return null
  const week=v.week.map(parseIntervals)
  return week.some(x=>x===null)?null:{enabled:v.enabled,duration:v.duration,week:week as Interval[][]}
}
export function bookingWindows(intervals:Interval[],duration:number,busy:{start:string;end:string}[]=[]):Interval[]{
  const slots:Interval[]=[]
  for(const interval of intervals){
    const from=minutes(interval.start),to=minutes(interval.end,true)
    const length=interval.fixed?to-from:duration
    if(from<0||!isVisitDuration(length))continue
    for(let start=from;start+length<=to;start+=length){
      if(!busy.some(b=>minutes(b.start)<start+length&&minutes(b.end,true)>start))slots.push({start:clock(start),end:clock(start+length)})
    }
  }
  return slots
}
export function candidateSlots(intervals:Interval[],duration:number,busy:{start:string;end:string}[]){
  return bookingWindows(intervals,duration,busy).map(w=>w.start)
}
export function bookingFields(value:Record<string,unknown>){
  const name=typeof value.name==='string'?value.name.trim():''
  const phone=typeof value.phone==='string'?value.phone.trim().replace(/[\s()-]/g,''):''
  const note=typeof value.note==='string'?value.note.trim():''
  if(!name||name.length>80||!/^\+?\d{7,15}$/.test(phone)||note.length>500||!['lv','ru','en'].includes(String(value.locale)))return null
  return {name,phone,note,locale:String(value.locale)}
}

// Reject nonexistent or ambiguous wall-clock times during DST changes.
export function rigaInstant(date:string,time:string):number|null{
  if(time==='24:00'){date=addDays(date,1);time='00:00'}
  const naive=Date.parse(date+'T'+time+':00Z')
  if(!Number.isFinite(naive))return null
  const offsets=new Set<number>()
  for(const delta of [-86400000,86400000]){
    const probe=naive+delta,local=rigaClock(probe)
    offsets.add(Date.parse(local.date+'T'+local.time+':00Z')-probe)
  }
  const matches=[...offsets].map(offset=>naive-offset).filter(t=>{const local=rigaClock(t);return local.date===date&&local.time===time})
  return matches.length===1?matches[0]:null
}
export function validBookingTime(date:string,start:string,end:string,duration:number,earliest:number){
  const a=rigaInstant(date,start),b=rigaInstant(date,end)
  return a!==null&&b!==null&&a>=earliest&&b-a===duration*60000
}
