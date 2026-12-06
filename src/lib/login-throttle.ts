import { adminDataDir, withAdminDb } from '@/lib/admin-db'
const windowMs=5*60000,limit=30
let local={window:0,count:0}
export function takeLoginAttempt(now=Date.now()){
  const window=Math.floor(now/windowMs)
  if(!adminDataDir()){
    if(process.env.NODE_ENV==='production')throw new Error('Admin storage required')
    if(local.window!==window)local={window,count:0}
    return ++local.count<=limit
  }
  return withAdminDb(db=>{
    db.exec('CREATE TABLE IF NOT EXISTS login_quota (slot INTEGER PRIMARY KEY, count INTEGER NOT NULL); BEGIN IMMEDIATE')
    try{
      db.prepare('DELETE FROM login_quota WHERE slot<?').run(window)
      const row=db.prepare('SELECT count FROM login_quota WHERE slot=?').get(window)
      if(Number(row?.count||0)>=limit){db.exec('COMMIT');return false}
      db.prepare('INSERT INTO login_quota(slot,count) VALUES (?,1) ON CONFLICT(slot) DO UPDATE SET count=count+1').run(window)
      db.exec('COMMIT');return true
    }catch(e){db.exec('ROLLBACK');throw e}
  })
}
