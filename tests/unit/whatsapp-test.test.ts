import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DatabaseSync } from 'node:sqlite'
import { createTestQueue, DAY, sendMetaHello } from '../../scripts/whatsapp-test-lib.mjs'

const now=Date.parse('2026-12-06T08:00:00Z')
const starts=Date.parse('2026-12-09T12:30:00Z')
const visit={id:'demo-test',date:'2026-12-09',time:'14:30',cabinet:'imanta',locale:'ru'}
let db,queue,send
beforeEach(()=>{
  db=new DatabaseSync(':memory:')
  queue=createTestQueue(db)
  send=vi.fn(async()=>{})
})
afterEach(()=>db.close())

describe('isolated WhatsApp test queue',()=>{
  it('sends one confirmation immediately and one reminder at T-24h, not on replay',async()=>{
    queue.addVisit({...visit, phone:'SHOULD_NOT_APPEAR', note:'PRIVATE'})
    expect(await queue.tick(now,send)).toBe(0)
    expect(queue.confirm(visit.id,now)).toBe(true)
    expect(queue.confirm(visit.id,now)).toBe(false)
    expect(await queue.tick(now,send)).toBe(1)
    expect(await queue.tick(starts-DAY-1,send)).toBe(0)
    expect(await queue.tick(starts-DAY,send)).toBe(1)
    expect(await queue.tick(starts-DAY,send)).toBe(0)
    expect(send.mock.calls.map(([m])=>m.kind)).toEqual(['confirmation','reminder'])
    expect(send.mock.calls[0][0].text).toContain('[TEST] Запись подтверждена: 2026-12-09 · 14:30')
    expect(JSON.stringify(send.mock.calls)).not.toMatch(/SHOULD_NOT_APPEAR|PRIVATE/)
    expect(db.prepare('PRAGMA table_info(whatsapp_demo_visit)').all().map(row=>row.name)).not.toContain('phone')
  })

  it('drops all queued messages on cancellation',async()=>{
    queue.addVisit(visit)
    queue.confirm(visit.id,now)
    queue.cancel(visit.id)
    expect(await queue.tick(starts-DAY,send)).toBe(0)
    expect(send).not.toHaveBeenCalled()
    expect(queue.jobs().map(x=>x.state)).toEqual(['cancelled','cancelled'])
  })

  it('replaces the old reminder on reschedule, while keeping only one confirmation',async()=>{
    queue.addVisit(visit)
    queue.confirm(visit.id,now)
    await queue.tick(now,send)
    expect(queue.reschedule(visit.id,'2026-12-10','15:00',now)).toBe(true)
    expect(await queue.tick(starts-DAY,send)).toBe(0)
    expect(await queue.tick(Date.parse('2026-12-09T13:00:00Z'),send)).toBe(1)
    expect(send.mock.calls.map(([m])=>m.kind)).toEqual(['confirmation','reminder'])
    expect(send.mock.calls[1][0].text).toContain('2026-12-10 · 15:00')
  })

  it('does not queue a late reminder, nor send a queued message after the appointment starts',async()=>{
    queue.addVisit(visit)
    queue.confirm(visit.id,starts-DAY+1)
    expect(queue.jobs().map(x=>x.kind)).toEqual(['confirmation'])
    expect(await queue.tick(starts,send)).toBe(0)
    expect(queue.jobs()[0].state).toBe('cancelled')
  })

  it('claims a job once and never retries an outcome that could have delivered',async()=>{
    queue.addVisit(visit)
    queue.confirm(visit.id,now)
    let fail
    const blocked=new Promise((_,reject)=>{ fail=reject })
    const sending=queue.tick(now,()=>blocked)
    expect(await queue.tick(now,send)).toBe(0)
    fail(new Error('private response'))
    await expect(sending).rejects.toThrow('no automatic retry')
    expect(await queue.tick(now,send)).toBe(0)
    expect(queue.jobs()[0].state).toBe('unknown')
  })

  it('rejects real booking IDs, invalid locale/cabinet, and ambiguous Riga times',()=>{
    for (const patch of [{id:'real-appointment'},{locale:'constructor'},{cabinet:'other'},{date:'2027-10-31',time:'03:30'}]) {
      expect(()=>queue.addVisit({...visit,...patch})).toThrow()
    }
  })
})

const env={
  SWEET_WA_ALLOW_META_TEST:'1',
  SWEET_WA_META_TEST_TOKEN:'FAKE_TOKEN_THAT_IS_NEVER_SENT',
  SWEET_WA_META_TEST_PHONE_ID:'123456789',
  SWEET_WA_META_TEST_SENDER:'+15551512000',
  SWEET_WA_META_TEST_TO:'+37120000000',
}
describe('Meta hello_world guard',()=>{
  it('refuses disabled, hosted, production, multi-recipient, or non-test sender configurations',async()=>{
    const mock=vi.fn()
    for (const change of [{SWEET_WA_ALLOW_META_TEST:''},{NODE_ENV:'production'},{RAILWAY_ENVIRONMENT_ID:'any'},{SWEET_WA_META_TEST_TO:'+37120000000,+37120000001'},{SWEET_WA_META_TEST_SENDER:'+37120000001'}]) {
      await expect(sendMetaHello({...env,...change},mock)).rejects.toThrow()
    }
    expect(mock).not.toHaveBeenCalled()
  })

  it('makes no send request if Graph returns a different sender',async()=>{
    const mock=vi.fn(async()=>Response.json({display_phone_number:'+371 20 000 001'}))
    await expect(sendMetaHello(env,mock)).rejects.toThrow('not confirmed')
    expect(mock).toHaveBeenCalledTimes(1)
  })

  it('uses the single verified recipient and only the stock test template',async()=>{
    const mock=vi.fn()
      .mockResolvedValueOnce(Response.json({display_phone_number:'+1 555-151-2000'}))
      .mockResolvedValueOnce(Response.json({messages:[{id:'sample'}]}))
    await sendMetaHello(env,mock)
    expect(mock).toHaveBeenCalledTimes(2)
    expect(mock.mock.calls[1][0]).toBe('https://graph.facebook.com/v27.0/123456789/messages')
    expect(JSON.parse(mock.mock.calls[1][1].body)).toEqual({
      messaging_product:'whatsapp',to:'37120000000',type:'template',
      template:{name:'hello_world',language:{code:'en_US'}},
    })
  })
})
