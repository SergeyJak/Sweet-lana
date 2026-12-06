import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-request'
import { trafficEnabled, trafficSummary } from '@/lib/admin-traffic'
export const dynamic='force-dynamic'
export async function GET(request:NextRequest) {
  const denied=await requireAdmin(request)
  if(denied) return denied
  if(!trafficEnabled()) return new Response(null,{status:404})
  try { return NextResponse.json(trafficSummary(Number(request.nextUrl.searchParams.get('days'))),{headers:{'Cache-Control':'no-store'}}) }
  catch { return new Response(null,{status:503}) }
}
