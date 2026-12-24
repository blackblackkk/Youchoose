import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { setupActivity, recordEvent } from './activity.mjs'
import { fresh, person, run, attachReferral } from './dist/core.js'
import { setupTech, saveLinks, techClick, techStats, attachTech, forgetTech } from './tech-refs.mjs'

const db = new PGlite()
const originalNow = Date.now
const midnight = Date.parse('2026-12-22T00:00:00+03:00')
const day = 86400000
let now = midnight
Date.now = () => now
try {
  await setupActivity(db)
  await setupTech(db)
  await setupTech(db)
  const tables = await db.query("SELECT relrowsecurity FROM pg_class WHERE relname LIKE 'yf_tech_%' AND relkind='r'")
  assert.equal(tables.rows.length, 3)
  assert(tables.rows.every((t) => t.relrowsecurity))
  const s = fresh()
  const a = { code:'a'.repeat(24), uid:'12345', active:true }
  const b = { code:'b'.repeat(24), uid:'45678', active:true }
  const c = { code:'c'.repeat(24), uid:'55555', active:false }
  const start = (uid, link=a) => attachTech(s, db, uid, '/start yf_' + link.code)
  const stats = async (code=a.code, from=midnight, to=midnight+day) =>
    (await techStats(s, db, [code], from, to))[0]
  const empty = { code:a.code, clicks:0, starts:0, registrations:0, verified:0, payers:0 }
  await saveLinks(db, [a,b,c])
  await saveLinks(db, [a])
  await assert.rejects(saveLinks(db, [{ ...a, uid:b.uid }]))
  await assert.rejects(saveLinks(db, [{ ...a, code:'bad' }]))
  await assert.rejects(techStats(s, db, [a.code], 50, 20))
  assert.deepEqual(await stats(), empty)
  assert.equal(await techClick(db,c.code), false)
  assert.equal(await techClick(db,'d'.repeat(24)), false)
  assert.equal(await techClick(db,'bad'), false)
  assert.equal(await techClick(db,a.code), true)
  assert.equal(await techClick(db,a.code), true)
  assert.equal(await start(a.uid), false)
  assert.equal(await start('20000',c), false)
  assert.equal(await attachTech(s,db,'20100','/start ref_' + a.code), false)
  assert.equal(await attachTech(s,db,'20120','/start yf_' + a.code + ' more'), false)
  await recordEvent(db,'30000','bot','start')
  assert.equal(await start('30000'), false)
  person(s,'30001')
  assert.equal(await start('30001'), false)
  const prior = JSON.stringify(s)
  assert.equal(await start('30002'), true)
  assert.equal(await start('30002',b), false)
  assert.equal(await start('30002'), false)
  assert.equal(JSON.stringify(s), prior)
  assert.deepEqual(await stats(), { ...empty, clicks:2, starts:1 })
  const inviter = Object.assign(person(s,'9999'), {sex:'w', photo:'a', status:'approved', base:now+day})
  attachReferral(s,'30002','/start ref_' + inviter.refCode)
  assert.equal(person(s,'30002').invitedBy, inviter.id)
  const owner = Object.assign(person(s,'9998'),{ role:'owner' })
  const member = async (uid, props) => {
    assert(await start(uid))
    return Object.assign(person(s,uid), props)
  }
  const f = await member('41',{sex:'w', firstEntry:now, status:'pending', photo:'portrait', revision:'pending'})
  run(s,owner,{op:'verify',id:f.id,revision:f.revision,accept:true})
  const m = await member('42',{sex:'m',firstEntry:now})
  run(s,owner,{op:'grant',id:m.id,plan:'base',days:30,paymentConfirmed:true})
  run(s,owner,{op:'grant',id:m.id,plan:'base',days:30,paymentConfirmed:true})
  assert.deepEqual(await stats(), { ...empty, clicks:2, starts:3, verified:1, payers:1 })
  f.name = 'F'
  delete f.firstEntry
  const completed = {sex:'m',name:'M',revision:'complete',status:'approved'}
  Object.assign(m,completed)
  delete m.firstEntry
  for (const [uid, amount, status] of [['43',0,'paid'],['44',70,'refunded'],['45',70,'paid']]) {
    await member(uid,completed)
    s.orders.push({uid,amount,status,paid:now,plan:'base'})
  }
  await member('46',{...completed,created:now-day})
  await member('47',{...completed,illustratedDemo:true})
  await member('48',{...completed,role:'mod'})
  const total = { ...empty, clicks:2, starts:6, registrations:5, verified:1, payers:2 }
  assert.deepEqual(await stats(), total)
  assert.deepEqual(await stats(b.code),{...empty,code:b.code})
  now += day
  assert(await techClick(db,a.code))
  assert(await start('49'))
  assert.deepEqual(await stats(), total)
  assert.deepEqual(await stats(a.code,now,now+day),{ ...empty,clicks:1,starts:1 })
  await saveLinks(db,[{ ...a, active:false }])
  assert.equal(await start('50'),false)
  assert.equal(await techClick(db,a.code),false)
  assert.deepEqual(await stats(),total)
  await forgetTech(db,m.uid)
  assert.deepEqual(await stats(),{ ...total,starts:5,registrations:4,payers:1 })
  assert.equal((await techStats(s,db,[a.code,b.code],midnight,now+day)).length,2)
  s.orders.push({uid:f.uid,amount:0,status:'paid',paid:now,plan:'base'})
  assert.equal((await stats()).payers,1)
  run(s,owner,{op:'grant',id:f.id,plan:'base',days:30,paymentConfirmed:true})
  assert.equal((await stats()).payers,2)
  assert.equal((await stats()).verified,1)
  console.log('Tech referrals: RLS, unique first touch, MSK days, existing customers, paid-only outcomes, revocation & erasure OK')
} finally {
  Date.now = originalNow
  await db.close()
}
