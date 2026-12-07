import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { rigaInstant } from '../src/lib/booking-model.ts'
import { createTestQueue, DAY, demoVisit, sendMetaHello } from './whatsapp-test-lib.mjs'

const args=process.argv.slice(2)
try {
  if (args.length===1 && args[0]==='--meta-test') {
    await sendMetaHello(process.env)
    console.log('Meta accepted hello_world. Confirm it arrived on the verified recipient phone.')
  } else if (!args.length || (args.length===1 && args[0]==='--dry-run')) {
    const directory=mkdtempSync(join(tmpdir(),'sweet-whatsapp-demo-'))
    const db=new DatabaseSync(join(directory, 'notifications-demo.sqlite'))
    try {
      const queue=createTestQueue(db), now=Date.now(), visit=demoVisit(now)
      const reminderTime=rigaInstant(visit.date,visit.time)-DAY, sends=[]
      queue.addVisit(visit)
      queue.confirm(visit.id,now)
      const capture=async (message)=>{ sends.push(message) }
      assert.equal(await queue.tick(now,capture),1)
      assert.equal(await queue.tick(reminderTime-1,capture),0)
      assert.equal(await queue.tick(reminderTime,capture),1)
      assert.equal(await queue.tick(reminderTime,capture),0)
      for (const {text} of sends) console.log(text)
      console.log('Dry run: 1 confirmation, 1 reminder, 0 duplicates; no network or production data used.')
    } finally { db.close(); rmSync(directory,{recursive:true,force:true}) }
  } else throw new Error('Usage: npm run whatsapp:test -- [--dry-run | --meta-test]')
} catch (error) {
  console.error(error instanceof Error ? error.message : 'WhatsApp smoke failed')
  process.exitCode=1
}
