// Exercise the same database lock, moderation and access grants as the primary bot.
// No external requests, customer data or real credentials.
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { storage } from './store.mjs'
import { day, person, run } from './dist/core.js'
import { savePhoto } from './media.mjs'
import { control, pendingSignals, referralAudit, checkReferralIsolation, startCenterRelay } from './control.mjs'
import { createHmac } from 'node:crypto'
import { attachTech, saveLinks, techClick } from './tech-refs.mjs'

const db = new PGlite()
const staff = (role, n) => ({ id:'staff-' + n, tg:String(900000000 + n), role })
const mod = staff('mod',1), other = staff('mod',2), admin = staff('admin',3)
const owner = staff('owner',4), blocked = staff('admin',5), tech = staff('tech',6)
const woman = '100000001', author = '100000002', buyer = '100000003'
const photo = 'data:image/jpeg;base64,cGhvdG8='
const video = 'data:video/mp4;base64,dmlkZW8='
const post = { op:'post', goals:['Общение'], title:'Книжный клуб', body:'Ищу компанию на выставку', country:'Россия', city:'Москва' }
const confirmed = { amount:70, days:30, paymentConfirmed:true }

try {
  const tx = await storage(db)
  const queue = async (actor=admin) => (await control(tx,{ op:'queue', actor })).items
  const get = async (kind) => (await queue()).find((r) => r.kind === kind)
  const review = async (actor, row, action, fields={}) =>
    control(tx,{ op:'review', actor, key:row.key, action, ...fields })
  const denied = (...args) => assert.rejects(review(...args))
  const profile = (uid) => tx((s) => s.users.find((p) => p.uid === uid))
  const createVerification = (uid) => tx(async (s,client) => {
    const p = person(s,uid)
    p.alerts = true
    run(s,p,{ op:'beginEntry',sex:'w',adult:true,consent:true },false)
    await savePhoto(client,p,photo)
    await client.query('INSERT INTO recordings(id,video) VALUES ($1,$2)',[p.id,video])
    run(s,p,{ op:'profile',consent:true,task:'Поднимите руку' },false)
    return p.id
  })
  const stored = async (id) => {
    const { rows } = await tx.query(
      'SELECT EXISTS(SELECT 1 FROM recordings WHERE id=$1) AS video, EXISTS(SELECT 1 FROM portraits WHERE id=$1) AS photo',
      [id],
    )
    return rows[0]
  }
  const vid = await createVerification(woman)
  await tx((s) => {
    const p = Object.assign(person(s,author),{
      name:'Автор', sex:'w', status:'approved', photo:crypto.randomUUID(), alerts:true, base:Date.now()+day,
    })
    run(s,p,post,false)
    const b = person(s,buyer)
    b.alerts = true
    run(s,b,{ op:'beginEntry',sex:'m',adult:true },false)
    run(s,b,{ op:'paymentOpened' },false)
    person(s,blocked.tg).banned = true
  })
  const initial = await queue(mod)
  assert.deepEqual(initial.map((i) => i.kind).sort(),['ad','payment','verify'])
  assert(!JSON.stringify(initial).includes('base64,'))
  assert.equal(initial.find((i) => i.kind === 'payment').price30,undefined)
  assert.equal(initial.find((i) => i.kind === 'payment').price90,undefined)
  await assert.rejects(queue(tech))
  await assert.rejects(queue(blocked))
  // The relay must not take a lock or include a name, username, ID or payment code.
  const key='test-only'.repeat(8)
  const messages=await pendingSignals(tx,key)
  assert.deepEqual(messages.map(x=>x.key).sort(),initial.map(x=>x.key).sort())
  for(const item of messages) {
    assert.deepEqual(Object.keys(item).sort(),['at','key','kind','skip'])
    const uid={payment:buyer,ad:author,verify:woman}[item.kind]
    assert.equal(item.skip,createHmac('sha256',key).update('yf-skip-v1\n'+uid).digest('hex'))
  }
  const empty={links:0,active:0,clicks:0,starts:0,registrations:0,verified:0,payers:0,ok:true}
  assert.deepEqual(await referralAudit(tx),empty)
  assert.deepEqual(await checkReferralIsolation(db),{clicks:2,starts:2,registrations:2,verified:1,payers:1})
  assert.deepEqual(await referralAudit(tx),empty)
  // Never reach a public host. Run the timer callbacks against an in-memory receiver.
  const schedule=globalThis.setTimeout, send=globalThis.fetch, log=console.info
  const pendingTimers=[],signals=[],output=[]
  const oldURL=process.env.YF_CENTER_URL, oldKey=process.env.YF_CENTER_KEY
  try {
    process.env.YF_CENTER_URL='https://test.chatgpt.site/'
    process.env.YF_CENTER_KEY=key
    globalThis.setTimeout=(fn,ms,...rest)=>{
      if(ms!==10000&&ms!==35000)return schedule(fn,ms,...rest)
      pendingTimers.push({fn,ms})
      return {unref(){}}
    }
    console.info=(...args)=>output.push(args)
    globalThis.fetch=async (url,{headers,body})=>{
      const expected=createHmac('sha256',key).update('yf-signal-v1\n'+body).digest('hex')
      signals.push({url:String(url),headers,expected,payload:JSON.parse(body)})
      return Response.json({ok:true,sent:2,failed:0,recipients:3,admins:2,mods:1,developer:0,private:woman})
    }
    const stop=startCenterRelay(tx)
    for(const delay of [10000,35000,35000]){
      const t=pendingTimers.shift()
      assert.equal(t.ms,delay)
      await t.fn()
    }
    stop()
    assert.equal(signals.length,3)
    assert.equal(new Set(signals.map(s=>s.payload.nonce)).size,3)
    for(const {url,headers,expected,payload} of signals){
      assert.equal(url,'https://test.chatgpt.site/api')
      assert.equal(headers['X-YF-Signal'],expected)
      assert.equal(payload.op,'signal')
      assert.equal(payload.pending,3)
      assert.deepEqual(payload.items,messages)
      assert.deepEqual(payload.refs,empty)
    }
    assert.equal(output.length,3)
    for(const [label,serialized] of output){
      assert.equal(label,'Control Center signal OK')
      assert.deepEqual(JSON.parse(serialized),{sent:2,failed:0,recipients:3,admins:2,mods:1,developer:0,ad:1,payment:1,verify:1,refs:empty})
    }
  } finally {
    globalThis.setTimeout=schedule
    globalThis.fetch=send
    console.info=log
    if(oldURL===undefined)delete process.env.YF_CENTER_URL;else process.env.YF_CENTER_URL=oldURL
    if(oldKey===undefined)delete process.env.YF_CENTER_KEY;else process.env.YF_CENTER_KEY=oldKey
  }
  console.log('Control relay: signed notifications, skip own request, aggregate logging and rollback isolation OK')
  const verify = await get('verify')
  await denied({ ...mod,tg:woman },verify,'take')
  await denied(blocked,verify,'take')
  await denied(tech,verify,'take')
  await denied(mod,verify,'media')
  await denied(mod,verify,'accept')
  const race = await Promise.allSettled([mod,other].map((r) => review(r,verify,'take')))
  assert.equal(race.filter((r) => r.status === 'fulfilled').length,1)
  const [winner,loser] = race[0].status === 'fulfilled' ? [mod,other] : [other,mod]
  const assigned = await get('verify')
  assert.equal(assigned.claimedBy,winner.id)
  assert(assigned.claimUntil > Date.now())
  await denied(loser,verify,'media')
  await denied(loser,verify,'release')
  await denied(loser,verify,'accept')
  const media = await review(winner,verify,'media')
  assert.equal(media.photo,photo)
  assert.equal(media.video,video)
  assert.equal((await review(winner,verify,'accept')).ok,true)
  const verified = await profile(woman)
  assert.equal(verified.status,'approved')
  assert(verified.referralVerifiedAt)
  assert.deepEqual(await stored(vid),{ video:false,photo:true })
  await denied(winner,verify,'media')
  await denied(winner,verify,'accept')

  const rejectedId = await createVerification('100000004')
  const rejected = await get('verify')
  await review(admin,rejected,'take')
  await tx.query('DELETE FROM recordings WHERE id=$1',[rejectedId])
  await denied(admin,rejected,'accept')
  await denied(admin,rejected,'reject',{ reason:' ' })
  await review(admin,rejected,'reject',{ reason:'Повторите видео' })
  assert.equal((await profile('100000004')).reason,'Повторите видео')
  assert.deepEqual(await stored(rejectedId),{ video:false,photo:false })

  const ad = await get('ad')
  await denied({ ...mod,tg:author },ad,'take')
  await review(mod,ad,'take')
  // An author edits the advert directly in the main app while it is under review.
  await tx((s) => run(s,person(s,author),{ ...post,id:s.ads[0].id,body:'Обновлённое описание' },false))
  await denied(mod,ad,'accept')
  assert.equal(await tx((s) => s.ads[0].status),'pending')
  const revised = await get('ad')
  assert.notEqual(ad.key,revised.key)
  await review(mod,revised,'take')
  await denied(mod,revised,'media')
  await tx.query('UPDATE yf_control_claims SET expires=0 WHERE key=$1',[revised.key])
  await denied(mod,revised,'accept')
  await review(other,revised,'take')
  await review(other,revised,'accept')
  await tx((s) => {
    assert.equal(s.ads[0].status,'approved')
    assert(s.ads[0].published)
    assert(s.jobs.some((j) => j.uid === author && j.text.includes('одобрено')))
  })

  const payment = await get('payment')
  assert.equal(payment.price30,70)
  assert.equal(payment.price90,120)
  await denied({ ...admin,tg:buyer },payment,'take')
  await review(mod,payment,'take')
  await denied(mod,payment,'accept',confirmed)
  await denied(mod,payment,'reject',{ reason:'Возврат' })
  await review(mod,payment,'release')
  await denied(admin,payment,'accept',confirmed)
  await review(admin,payment,'take')
  await denied(admin,payment,'reject',{ reason:'Возврат' })
  await denied(admin,payment,'accept',{...confirmed,paymentConfirmed:false})
  await denied(admin,payment,'accept',{...confirmed,amount:120})
  await denied(admin,payment,'accept',{...confirmed,days:60})
  assert.equal((await profile(buyer)).base,0)
  const before = Date.now()
  await review(admin,payment,'accept',confirmed)
  const granted = await profile(buyer)
  assert(granted.base >= before + 30*day && granted.base <= Date.now() + 30*day)
  assert(granted.referralPaymentAt && !granted.accessRequestedAt)
  await denied(admin,payment,'accept',confirmed)
  await denied(owner,payment,'take')
  assert.equal((await profile(buyer)).base,granted.base)
  assert.equal(await tx((s) => s.audit.filter((a) => a.action === 'confirmSubscriptionPayment').length),1)
  assert.equal((await queue()).length,0)

  const quarterly = '100000005'
  await tx((s) => {
    const p = person(s,quarterly)
    run(s,p,{ op:'beginEntry',sex:'m',adult:true },false)
    run(s,p,{ op:'paymentOpened' },false)
  })
  const q = await get('payment')
  await review(owner,q,'take')
  await review(owner,q,'accept',{ amount:120,days:90,paymentConfirmed:true })
  assert((await profile(quarterly)).base >= before + 90*day)
  assert.equal((await queue()).length,0)
  assert.equal(await profile(owner.tg),undefined)
  await tx((s) => run(s,person(s,woman),{op:'paymentOpened'},false))
  const female = await get('payment')
  assert.equal(female.sex,'w')
  assert.equal(female.price30,30)
  assert.equal(female.price90,undefined)
  assert.equal((await pendingSignals(tx,key))[0].key,female.key)
  await review(admin,female,'take')
  await denied(admin,female,'accept',confirmed)
  await denied(admin,female,'accept',{...confirmed,amount:30,days:90})
  await review(admin,female,'accept',{...confirmed,amount:30})
  assert((await profile(woman)).base >= before + 30*day)
  await denied(admin,female,'accept',{...confirmed,amount:30})
  const { receipts } = await control(tx,{ op:'queue',actor:owner })
  assert.equal(receipts.filter((r) => r.kind === 'verify').length,1)
  assert.deepEqual(receipts.filter((r) => r.kind === 'payment').map((r) => r.amount).sort((a,b) => a-b),[30,70,120])
  assert.equal(receipts.find((r) => r.amount===30).sex,'w')
  const ack = { op:'ack',actor:owner,ids:receipts.map((r) => r.id) }
  await control(tx,ack)
  await control(tx,ack)
  assert.deepEqual((await control(tx,{ op:'queue',actor:owner })).receipts,[])
  assert.deepEqual(await pendingSignals(tx,key),[])
  const code='c'.repeat(24)
  await saveLinks(tx,[{code,active:true,uid:tech.tg}])
  await techClick(tx,code)
  await tx(async(s,client)=>{
    for(const uid of ['200001','200002','200003']){
      assert.equal(await attachTech(s,client,uid,'/start yf_'+code),true)
      const p=person(s,uid)
      Object.assign(p,{sex:'m',name:'test',revision:'complete',referralPaymentAt:Date.now()})
      if(uid==='200002')p.created-=day
      if(uid==='200003')p.banned=true
    }
  })
  const stats={...empty,links:1,active:1,clicks:1,starts:1,registrations:1,payers:1}
  assert.deepEqual(await referralAudit(tx),stats)
  await checkReferralIsolation(db)
  assert.deepEqual(await referralAudit(tx),stats)
  await tx(s => Object.assign(person(s,'200001'),{sex:'w',referralVerifiedAt:Date.now()}))
  assert.deepEqual(await referralAudit(tx),{...stats,verified:1})
  // Two independently measured sources in one Moscow day for the same employee.
  const now=Date.now
  try {
    const from=Date.parse('2026-12-22T21:00:00Z')
    Date.now=()=>from+3600000
    const refs=async(actor,links)=>(await control(tx,{op:'refs',actor,links,from,to:from+day})).rows
    const link=code=>({code,uid:tech.tg,active:true})
    const a=link('d'.repeat(24)),b=link('e'.repeat(24)),fresh=link('f'.repeat(24))
    const zero={clicks:0,starts:0,registrations:0,verified:0,payers:0}
    assert.deepEqual(await refs(tech,[]),[])
    assert.deepEqual(await refs(tech,[a]),[{code:a.code,...zero}])
    assert.deepEqual(await refs(tech,[a,b]),[{code:a.code,...zero},{code:b.code,...zero}])
    await assert.rejects(refs(staff('staff',9),[a]))
    await assert.rejects(refs(tech,[a,{...b,uid:other.tg}]))
    await assert.rejects(refs(tech,[a,{...b,active:false}]))
    await assert.rejects(refs(tech,[a,a]))
    const second=staff('tech',10)
    await assert.rejects(refs(second,[fresh,b].map(l=>({...l,uid:second.tg}))))
    assert.equal(await techClick(tx,fresh.code),false) // Mixed batches roll back in full.
    for(const l of [a,b,a])assert.equal(await techClick(tx,l.code),true)
    await tx(async(s,client)=>{
      for(const [uid,sex,primary,alternate] of [['310001','m',a,b],['310002','w',b,a]]){
        assert(await attachTech(s,client,uid,'/start yf_'+primary.code))
        assert(!await attachTech(s,client,uid,'/start yf_'+alternate.code))
        const p=person(s,uid)
        Object.assign(p,{sex,name:'fixture',revision:'complete',status:'approved'})
        if(sex==='m')p.referralPaymentAt=Date.now()
        else p.referralVerifiedAt=Date.now()
      }
    })
    const paid={code:a.code,clicks:2,starts:1,registrations:1,verified:0,payers:1}
    const verified={code:b.code,clicks:1,starts:1,registrations:1,verified:1,payers:0}
    assert.deepEqual(await refs(tech,[b,a]),[verified,paid])
    assert.deepEqual(await refs(admin,[a,{...b,active:false}]),[paid,verified])
    await assert.rejects(refs(tech,[a,b]))
    assert.equal(await techClick(tx,b.code),false)
    assert.deepEqual(await refs(tech,[a]),[paid])
    assert.deepEqual(await refs(owner,[a,b]),[paid,verified])
    assert.deepEqual(await refs(tech,[a,b]),[paid,verified])
    const many=Array.from({length:201},(_,i)=>link(i.toString(16).padStart(24,'0')))
    await assert.rejects(refs(tech,many))
    assert.equal((await refs(tech,many.slice(0,200))).length,200)
    assert.equal((await refs(tech,many.slice(200))).length,1)
  } finally {Date.now=now}
  console.log('Control referrals: same-day links, first touch, per-link results, authority, revocation and batching OK')
  console.log('Control queue: permissions, claim race, media lifecycle, revisions, notification, payment validation, 30/90 days and replay OK')
} finally {
  await db.close()
}
