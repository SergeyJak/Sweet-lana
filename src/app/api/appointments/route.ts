import { NextResponse } from 'next/server'
import { allowedOrigin,boundedJson } from '@/lib/admin-request'
import { availability,bookingAvailable,createAppointment,BookingError } from '@/lib/appointments'
import { isCabinet,monthDays,rigaClock,addDays } from '@/lib/booking-model'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'no-store'}
export async function GET(request:Request){
  if(!bookingAvailable())return NextResponse.json({enabled:false},{headers})
  const q=new URL(request.url).searchParams,cabinet=q.get('cabinet'),today=rigaClock().date,month=q.get('month')||today.slice(0,7)
  if(!isCabinet(cabinet)||!monthDays(month).length||month<today.slice(0,7)||month>addDays(today,60).slice(0,7))return new Response(null,{status:400})
  try{return NextResponse.json(availability(cabinet,month),{headers})}catch{return new Response(null,{status:503})}
}
export async function POST(request:Request){
  if(!bookingAvailable())return new Response(null,{status:404})
  if(!allowedOrigin(request))return new Response(null,{status:403})
  const v=await boundedJson(request).catch(()=>null) as Record<string,unknown>|null
  if(!v||!isCabinet(v.cabinet)||v.agreed!==true)return new Response(null,{status:400})
  try{const result=createAppointment(v.cabinet,v);return NextResponse.json(result,{status:201,headers})}
  catch(e){return NextResponse.json({error:e instanceof BookingError?e.message:'unavailable'},{status:e instanceof BookingError?e.status:503,headers})}
}
