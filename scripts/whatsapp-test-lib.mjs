import { addDays, isDate, rigaClock, rigaInstant } from '../src/lib/booking-model.ts'

export const DAY = 24 * 60 * 60 * 1000
const testLabels = {
  lv: { confirmation:'Vizīte apstiprināta', reminder:'Atgādinājums par vizīti' },
  ru: { confirmation:'Запись подтверждена', reminder:'Напоминание о визите' },
  en: { confirmation:'Visit confirmed', reminder:'Appointment reminder' },
}
const testCabinets = {
  imanta: 'Sweet Perfect · Dammes iela 46A',
  center: 'Liderm · Hanzas iela 18',
}
const kinds = ['confirmation', 'reminder']

// A dedicated test database, deliberately separate from admin.sqlite.
export function createTestQueue(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS whatsapp_demo_visit (
      id TEXT PRIMARY KEY, cabinet TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL,
      locale TEXT NOT NULL, starts INTEGER NOT NULL, revision INTEGER NOT NULL,
      state TEXT NOT NULL CHECK(state IN ('pending','confirmed','cancelled'))
    );
    CREATE TABLE IF NOT EXISTS whatsapp_demo_outbox (
      visit_id TEXT NOT NULL, revision INTEGER NOT NULL, kind TEXT NOT NULL, due INTEGER NOT NULL,
      state TEXT NOT NULL CHECK(state IN ('queued','sending','sent','unknown','cancelled')),
      PRIMARY KEY(visit_id, revision, kind)
    );
  `)
  const selectVisit = db.prepare('SELECT * FROM whatsapp_demo_visit WHERE id=?')
  const insertJob = db.prepare("INSERT OR IGNORE INTO whatsapp_demo_outbox VALUES (?,?,?,?,'queued')")
  const mark = db.prepare("UPDATE whatsapp_demo_outbox SET state=? WHERE visit_id=? AND revision=? AND kind=? AND state='sending'")
  const cancelQueued = db.prepare("UPDATE whatsapp_demo_outbox SET state='cancelled' WHERE visit_id=? AND state='queued'")
  const claim = db.prepare(`
    UPDATE whatsapp_demo_outbox SET state='sending'
    WHERE rowid IN (
      SELECT o.rowid FROM whatsapp_demo_outbox o JOIN whatsapp_demo_visit v ON v.id=o.visit_id
      WHERE o.state='queued' AND o.due<=? AND v.starts>? AND v.state='confirmed'
        AND (o.kind='confirmation' OR o.revision=v.revision)
      ORDER BY o.due,o.kind,o.visit_id LIMIT 1
    ) RETURNING visit_id,revision,kind
  `)
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE')
    try { const result=fn(); db.exec('COMMIT'); return result }
    catch (error) { db.exec('ROLLBACK'); throw error }
  }
  function parseVisit(input) {
    if (!input || typeof input.id !== 'string' || !/^demo-[a-z0-9-]{1,48}$/.test(input.id)
        || typeof input.cabinet !== 'string' || !Object.hasOwn(testCabinets, input.cabinet)
        || typeof input.locale !== 'string' || !Object.hasOwn(testLabels, input.locale)
        || !isDate(input.date) || typeof input.time !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(input.time)) {
      throw new Error('Invalid synthetic visit')
    }
    const starts = rigaInstant(input.date, input.time)
    if (starts == null) throw new Error('Invalid Riga visit time')
    return { starts, cabinet:input.cabinet, locale:input.locale, id:input.id, date:input.date, time:input.time }
  }
  function scheduleReminder(visit, now) {
    // At less than 24h, the confirmation is enough; do not send a duplicate promptly.
    if (visit.starts-DAY >= now) insertJob.run(visit.id, visit.revision, 'reminder', visit.starts-DAY)
  }
  return {
    addVisit(input) {
      const v = parseVisit(input)
      db.prepare("INSERT INTO whatsapp_demo_visit VALUES (?,?,?,?,?,?,1,'pending')").run(v.id,v.cabinet,v.date,v.time,v.locale,v.starts)
    },
    confirm(id, now) {
      return transaction(() => {
        const v=selectVisit.get(id)
        if (!v || v.state !== 'pending' || v.starts<=now) return false
        db.prepare("UPDATE whatsapp_demo_visit SET state='confirmed' WHERE id=?").run(id)
        insertJob.run(id, v.revision, 'confirmation', now)
        scheduleReminder(v, now)
        return true
      })
    },
    reschedule(id, date, time, now) {
      return transaction(() => {
        const old=selectVisit.get(id)
        if (!old || old.state==='cancelled' || old.starts<=now) return false
        const v=parseVisit({ ...old, date, time })
        if (v.starts<=now) throw new Error('Synthetic visit must be in the future')
        if (old.starts===v.starts) return false
        const revision=old.revision+1
        db.prepare('UPDATE whatsapp_demo_visit SET date=?,time=?,starts=?,revision=? WHERE id=?').run(date,time,v.starts,revision,id)
        if (old.state==='confirmed') {
          db.prepare("UPDATE whatsapp_demo_outbox SET state='cancelled' WHERE visit_id=? AND kind='reminder' AND state='queued'").run(id)
          scheduleReminder({ ...v, revision },now)
        }
        return true
      })
    },
    cancel(id) {
      return transaction(() => {
        db.prepare("UPDATE whatsapp_demo_visit SET state='cancelled' WHERE id=?").run(id)
        cancelQueued.run(id)
      })
    },
    async tick(now, send) {
      db.prepare(`
        UPDATE whatsapp_demo_outbox SET state='cancelled' WHERE state='queued'
        AND visit_id IN (SELECT id FROM whatsapp_demo_visit WHERE starts<=?)
      `).run(now)
      let count=0
      for (;;) {
        const job=claim.get(now,now)
        if (!job) return count
        const visit=selectVisit.get(job.visit_id)
        if (!visit || visit.state!=='confirmed' || !kinds.includes(job.kind)
            || (job.kind==='reminder' && job.revision!==visit.revision)) {
          mark.run('cancelled',job.visit_id,job.revision,job.kind)
          continue
        }
        const text=`[TEST] ${testLabels[visit.locale][job.kind]}: ${visit.date} · ${visit.time} · ${testCabinets[visit.cabinet]}.`
        try { await send({ kind:job.kind, text }) }
        catch {
          // A timeout may already have delivered. Never automatically replay an ambiguous send.
          mark.run('unknown',job.visit_id,job.revision,job.kind)
          throw new Error('Synthetic send outcome is unknown; no automatic retry')
        }
        mark.run('sent',job.visit_id,job.revision,job.kind)
        count++
      }
    },
    jobs() { return db.prepare('SELECT * FROM whatsapp_demo_outbox ORDER BY due,kind').all() },
  }
}

export function demoVisit(now=Date.now()) {
  return { id:'demo-booking', date:addDays(rigaClock(now).date,3), time:'14:30', cabinet:'imanta', locale:'ru' }
}

// Connectivity smoke for an explicitly selected Meta-provisioned test sender.
// This does not read or send any outbox, booking, or customer data.
export async function sendMetaHello(env, fetcher=fetch) {
  if (env.NODE_ENV==='production' || env.RAILWAY_ENVIRONMENT_ID || env.SWEET_WA_ALLOW_META_TEST!=='1') {
    throw new Error('Meta test sending is disabled; run locally with explicit test opt-in')
  }
  const token=env.SWEET_WA_META_TEST_TOKEN
  const senderId=env.SWEET_WA_META_TEST_PHONE_ID
  const senderNumber=env.SWEET_WA_META_TEST_SENDER
  const recipient=env.SWEET_WA_META_TEST_TO
  const version=env.SWEET_WA_META_TEST_API_VERSION||'v27.0'
  // Constrain the smoke to the Meta +1 555 test-number range; refuse other sender numbers.
  if (!token || !/^[\w.-]{20,}$/.test(token) || !/^\d{6,25}$/.test(senderId||'')
      || !/^\+1555\d{7}$/.test(senderNumber||'') || !/^\+[1-9]\d{6,14}$/.test(recipient||'')
      || senderNumber===recipient || !/^v\d{1,2}\.0$/.test(version)) {
    throw new Error('Invalid Meta test setup: use the Meta test sender and one verified recipient')
  }
  const base=`https://graph.facebook.com/${version}/${senderId}`
  const headers={ Authorization:`Bearer ${token}`, 'Content-Type':'application/json' }
  const timeout=()=>AbortSignal.timeout(10000)
  try {
    const verify=await fetcher(base+'?fields=display_phone_number',{ headers, signal:timeout(), redirect:'error' })
    if (!verify.ok) throw new Error()
    const result=await verify.json()
    if (typeof result.display_phone_number!=='string' || '+'+result.display_phone_number.replace(/\D/g,'')!==senderNumber) {
      throw new Error()
    }
    const send=await fetcher(base+'/messages',{
      method:'POST', headers, signal:timeout(), redirect:'error',
      body:JSON.stringify({ messaging_product:'whatsapp', to:recipient.slice(1), type:'template',template:{ name:'hello_world', language:{ code:'en_US' } } }),
    })
    if (!send.ok || !(await send.json()).messages?.[0]?.id) throw new Error()
  } catch {
    // Never print Meta response bodies, recipient, tokens or their request config.
    throw new Error('Meta test send not confirmed; check API Setup and WhatsApp before manually retrying')
  }
}
