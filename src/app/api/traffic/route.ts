import { NextResponse } from 'next/server'
import { allowedOrigin, boundedJson } from '@/lib/admin-request'
import { parseTraffic, recordTraffic, trafficEnabled } from '@/lib/admin-traffic'
export const dynamic = 'force-dynamic'
export function GET() { return NextResponse.json({ enabled:trafficEnabled() },{headers:{'Cache-Control':'no-store'}}) }
export async function POST(request:Request) {
  if (!trafficEnabled()) return new Response(null,{status:404})
  if (!allowedOrigin(request)) return new Response(null,{status:403})
  let input
  try { input=parseTraffic(await boundedJson(request)) } catch { return new Response(null,{status:400}) }
  if (!input) return new Response(null,{status:400})
  try { recordTraffic(input,request.headers.get('user-agent')||'');return new Response(null,{status:204}) }
  catch { return new Response(null,{status:503}) }
}
