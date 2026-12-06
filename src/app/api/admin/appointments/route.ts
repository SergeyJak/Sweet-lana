import { NextRequest,NextResponse } from 'next/server'
import { requireAdmin,allowedOrigin,boundedJson } from '@/lib/admin-request'
import { bookingAdmin,saveSchedule,saveScheduleSettings,saveDay,createAppointment,updateAppointment,BookingError } from '@/lib/appointments'
import { isCabinet,isDate,rigaClock,addDays } from '@/lib/booking-model'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'no-store'}
export async function GET(request:NextRequest){
  const denied=await requireAdmin(request);if(denied)return denied
  const cabinet=request.nextUrl.searchParams.get('cabinet'),today=rigaClock().date,date=request.nextUrl.searchParams.get('date')||today
  if(!isCabinet(cabinet)||!isDate(date)||date<addDays(today,-90)||date>addDays(today,366))return new Response(null,{status:400})
  try{return NextResponse.json(bookingAdmin(cabinet,date),{headers})}catch{return new Response(null,{status:503})}
}
export async function POST(request:NextRequest){
  const denied=await requireAdmin(request);if(denied)return denied
  if(!allowedOrigin(request))return new Response(null,{status:403})
  const v=await boundedJson(request,32768).catch(()=>null) as Record<string,unknown>|null
  if(!v||!isCabinet(v.cabinet))return new Response(null,{status:400})
  try{
    if(v.action==='schedule')saveSchedule(v.cabinet,v.schedule)
    else if(v.action==='settings')saveScheduleSettings(v.cabinet,v.settings)
    else if(v.action==='day'&&isDate(v.date))saveDay(v.cabinet,v.date,v.intervals)
    else if(v.action==='manual')createAppointment(v.cabinet,v,true)
    else if(['confirmed','cancelled','reschedule'].includes(String(v.action)))updateAppointment(v.cabinet,v)
    else return new Response(null,{status:400})
    return NextResponse.json({ok:true},{headers})
  }catch(e){return NextResponse.json({error:e instanceof BookingError?e.message:'unavailable'},{status:e instanceof BookingError?e.status:503,headers})}
}
