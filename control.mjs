import {createHash, createHmac, timingSafeEqual, randomUUID} from 'node:crypto'
import {applicantTelegram, baseOptions, isAccessRequest, run, day, person} from './dist/core.js'
import {dropPhoto} from './media.mjs'
import {setupTech, saveLinks, techClick, techStats, attachTech} from './tech-refs.mjs'

const deny = (ok, message = 'Нет доступа.', status = 403) => {
  if (!ok) throw Object.assign(new Error(message), {status})
}
const privileged = role => ['owner','admin'].includes(role)
const digest = text => createHash('sha256').update(text).digest('hex')
const allowedID = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value)
const validLink = c => typeof c === 'string' && /^[0-9a-f]{24}$/.test(c)
const leaseMs = 10*60000

export async function setupControl(db) {
  await setupTech(db)
  await db.query('CREATE TABLE IF NOT EXISTS yf_control_claims (key text PRIMARY KEY, actor text NOT NULL, expires bigint NOT NULL)')
  await db.query('CREATE TABLE IF NOT EXISTS yf_control_receipts (id text PRIMARY KEY, payload jsonb NOT NULL)')
  await db.query('CREATE TABLE IF NOT EXISTS yf_control_nonce (key text PRIMARY KEY, expires bigint NOT NULL)')
  for(const name of ['claims','receipts','nonce'])
    await db.query('ALTER TABLE yf_control_'+name+' ENABLE ROW LEVEL SECURITY')
}

// Do not copy entire user profiles, hidden lists or verification files to the queue.
function pending(s, actor) {
  const people = new Map(s.users.map(u => [u.id,u]))
  const items = []
  const add = (kind,u,revision,at,ad) => {
    if (!u || u.banned || (actor && u.uid===actor.tg) || !revision) return
    const key = digest([kind,ad?.id || u.id,revision].join('/'))
    if (!actor) {items.push({key,kind,at:Number(at)||0,uid:u.uid});return}
    const dto = {
      key, kind, name: u.name || (kind==='payment'?'Заявка на подписку':'Участник You Found'),
      at: Number(at)||0, sex:u.sex, age:u.age, city:ad?.city || u.city,
      username: kind==='ad' ? undefined : applicantTelegram(u)?.username,
    }
    if (ad) Object.assign(dto, {title:ad.title,body:ad.body})
    if (kind==='verify') dto.task=u.task
    if (kind==='payment') {
      dto.paymentCode=u.paymentCode
      dto.renew=!!u.referralPaymentAt
      if (privileged(actor.role)) {
        for(const term of baseOptions(s.settings,u.sex)) dto['price'+term.days]=term.price
      }
    }
    items.push({dto,u,ad,revision})
  }
  for(const u of s.users) {
    if(u.status==='pending') add('verify',u,u.revision,u.submittedAt || u.created)
    const at = u.accessRequestedAt || u.managerRequest
    if(isAccessRequest(u)) add('payment',u,at,at)
  }
  for(const a of s.ads)
    if(a.status==='pending' && a.until>Date.now()) add('ad',people.get(a.owner),a.revision,a.submittedAt || a.created,a)
  return items
}

async function applyDecision(s,db,actor,entry,x) {
  const {dto,u,ad,revision}=entry
  const accept=x.action==='accept'
  deny(accept || x.action==='reject','Неизвестное действие.',400)
  const reason=typeof x.reason==='string' ? x.reason.trim() : ''
  if(!accept) deny(reason.length>0 && reason.length<=250,'Укажите причину отказа до 250 символов.',400)
  // A narrowly scoped delegated actor, never persisted to the primary roster.
  const reviewer={uid:actor.tg,id:'cc-'+actor.id,role:privileged(actor.role)?'admin':'mod'}
  if(dto.kind==='ad') {
    run(s,reviewer,{op:'moderate',id:ad.id,revision,accept,reason})
  } else if(dto.kind==='verify') {
    if(accept) {
      const match=await db.query('SELECT 1 FROM recordings JOIN portraits USING(id) WHERE id=$1',[u.id])
      deny(u.sex==='w' && u.photo && match.rows.length,'Нужна повторная верификация с фото и видео.',409)
    }
    run(s,reviewer,{op:'verify',id:u.id,revision,accept,reason})
    if(!accept) await dropPhoto(db,u)
    await db.query('DELETE FROM recordings WHERE id=$1',[u.id])
  } else {
    deny(accept && privileged(actor.role))
    const price=x.days===30 ? dto.price30 : dto.price90
    deny([30,90].includes(x.days) && x.paymentConfirmed===true && price>0 && x.amount===price,
      'Проверьте сумму, срок и получение оплаты. Обновите заявку.',409)
    run(s,reviewer,{op:'approveAccessRequest',id:u.id,requestAt:revision,days:x.days,paymentConfirmed:true})
  }
  if(accept && (dto.kind==='payment' || dto.kind==='verify')) {
    // Committed together with the decision. Retried until Control Center acknowledges.
    const receipt={id:randomUUID(),actor:actor.id,kind:dto.kind,at:Date.now(),client:digest('crm/'+u.id).slice(0,32)}
    if(dto.kind==='payment') Object.assign(receipt,{
      sex:u.sex,code:dto.paymentCode, amount:x.amount,days:x.days,renew:dto.renew,start:u.base-day*x.days,end:u.base,
    })
    await db.query('INSERT INTO yf_control_receipts(id,payload) VALUES ($1,$2)',[receipt.id,JSON.stringify(receipt)])
  }
}

export async function control(tx,x) {
  if(x.op==='ping' && allowedID(x.challenge))return {challenge:x.challenge}
  const {actor}=x
  deny(allowedID(actor?.id) && typeof actor.tg==='string' && /^[1-9]\d{3,15}$/.test(actor.tg))
  const manager=privileged(actor.role)
  if(x.op==='refs') {
    deny(manager || actor.role==='tech')
    // The limit is per signed batch, independent of how many links an employee creates.
    deny(Array.isArray(x.links) && x.links.length<=200 && x.links.every(l=>validLink(l?.code)))
    if(!manager) deny(x.links.every(l=>l.uid===actor.tg && l.active===true))
    const codes=x.links.map(l=>l.code)
    deny(new Set(codes).size===codes.length)
    return tx(async(s,db)=>{
      // Only a manager can restore disabled links. A stale report from a former
      // employee must not reactivate one after the manager's sync has committed.
      if(!manager && codes.length) {
        const inactive=await db.query('SELECT 1 FROM yf_tech_links WHERE code=ANY($1::text[]) AND NOT active LIMIT 1',[codes])
        deny(!inactive.rows.length)
      }
      await saveLinks(db,x.links)
      const rows=await techStats(s,db,codes,x.from,x.to)
      return {rows}
    })
  }
  deny(manager || actor.role==='mod')
  if(x.op==='ack') {
    deny(Array.isArray(x.ids) && x.ids.length<=25 && x.ids.every(allowedID))
    await tx.query('DELETE FROM yf_control_receipts WHERE id=ANY($1::text[])',[x.ids])
    return {ok:true}
  }
  deny(['queue','review'].includes(x.op))
  return tx(async(s,db)=>{
    deny(!s.users.some(u=>u.uid===actor.tg && u.banned))
    const entries=pending(s,actor)
    const now=Date.now()
    const outbox=async()=>(await db.query('SELECT payload FROM yf_control_receipts ORDER BY id LIMIT 20')).rows.map(r=>r.payload)
    if(x.op==='queue') {
      const claims=await db.query('SELECT key,actor,expires FROM yf_control_claims WHERE expires>$1',[now])
      const byId=new Map(claims.rows.map(r=>[r.key,r]))
      const items=entries.map(({dto})=>{
        const claim=byId.get(dto.key)
        if(claim) Object.assign(dto,{claimedBy:claim.actor,claimUntil:Number(claim.expires)})
        return dto
      }).sort((a,b)=>a.at-b.at)
      return {items,receipts:await outbox()}
    }
    const item=entries.find(e=>e.dto.key===x.key)
    deny(item,'Заявка уже обработана или изменена. Обновите список.',409)
    const {dto,u}=item
    // storage() serializes this whole transaction on the primary platform row.
    await db.query('DELETE FROM yf_control_claims WHERE expires<=$1',[now])
    const holder=(await db.query('SELECT actor FROM yf_control_claims WHERE key=$1',[x.key])).rows[0]
    if(x.action==='take') {
      deny(!holder || holder.actor===actor.id,'Заявка уже у другого сотрудника.',409)
      await db.query('INSERT INTO yf_control_claims(key,actor,expires) VALUES($1,$2,$3) ON CONFLICT(key) DO UPDATE SET expires=EXCLUDED.expires',[x.key,actor.id,now+leaseMs])
      return {ok:true}
    }
    deny(holder?.actor===actor.id,'Возьмите заявку в работу. Бронь действует 10 минут.',409)
    if(x.action==='media') {
      deny(dto.kind==='verify')
      const row=(await db.query('SELECT image AS photo,video FROM portraits JOIN recordings USING(id) WHERE id=$1',[u.id])).rows[0]
      return row || {}
    }
    if(x.action!=='release') await applyDecision(s,db,actor,item,x)
    await db.query('DELETE FROM yf_control_claims WHERE key=$1',[x.key])
    return {ok:true,receipts:await outbox()}
  })
}

// The browser has no bridge credentials. Authenticate the exact server payload,
// check its lifetime, then consume the request ID across all service instances.
export async function authenticateControl(tx,raw,signature,key) {
  deny(key && key.length>=40 && typeof signature==='string' && /^[a-f0-9]{64}$/.test(signature))
  const expected=createHmac('sha256',key).update('yf-center-v1\n'+raw).digest()
  deny(timingSafeEqual(Buffer.from(signature,'hex'),expected))
  const x=JSON.parse(raw)
  const now=Date.now()
  deny(Number.isSafeInteger(x.timestamp) && Math.abs(now-x.timestamp)<60000 && allowedID(x.nonce))
  const result=await tx.query(
    'WITH expired AS (DELETE FROM yf_control_nonce WHERE expires<$1) INSERT INTO yf_control_nonce(key,expires) VALUES($2,$3) ON CONFLICT DO NOTHING RETURNING key',
    [now,x.nonce,now+130000])
  deny(result.rows.length)
  return x
}

export async function routeControl(req,res,tx,path,botName) {
  if(path.startsWith('/r/')) {
    deny(req.method==='GET' || req.method==='HEAD','Страница недоступна.',405)
    const code=path.slice(3)
    const valid=validLink(code)
    const preview=/bot|crawler|spider|preview|whatsapp|facebookexternalhit|slack|discord/i.test(req.headers['user-agent']||'') ||
      /prefetch/.test((req.headers.purpose||'')+(req.headers['sec-purpose']||''))
    let forward=valid
    if (valid && req.method==='GET' && !preview)
      forward=await techClick(tx,code).catch(()=>true)
    res.setHeader('X-Robots-Tag','noindex, nofollow')
    res.writeHead(302,{Location:'https://t.me/'+botName+(forward?'?start=yf_'+code:'')})
    return res.end()
  }
  res.setHeader('Content-Type','application/json; charset=utf-8')
  deny(req.method==='POST' && req.headers['content-type']==='application/json' && req.headers['x-yf-signature'])
  let raw=''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    raw+=chunk
    deny(raw.length<=48000,'Слишком большой запрос.',413)
  }
  const x=await authenticateControl(tx,raw,req.headers['x-yf-signature'],process.env.YF_CENTER_KEY)
  return res.end(JSON.stringify(await control(tx,x)))
}


// Non-blocking, signed round trip after rollout. No staff or customer data.
export async function checkCenter(){
  const url = new URL('/api', process.env.YF_CENTER_URL)
  if (url.protocol!=='https:' || !url.hostname.endsWith('.chatgpt.site')) return
  for (const delay of [18000,35000,60000]) {
    await new Promise(resolve=>setTimeout(resolve,delay).unref())
    const timestamp=Date.now(),nonce=randomUUID()
    const signature=createHmac('sha256',process.env.YF_CENTER_KEY).update('yf-probe-v1\n'+timestamp+'\n'+nonce).digest('hex')
    const response=await fetch(url,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(18000),
      headers:{'Content-Type':'application/json','X-YF':'1','X-YF-Probe':signature},
      body:JSON.stringify({op:'probe',timestamp,nonce}),
    }).catch(()=>null)
    if(response?.ok && (await response.json().catch(()=>null))?.ok===true){
      console.info('Control Center handshake OK')
      return
    }
    console.warn('Control Center handshake retry',response?.status||'network')
  }
}


// No FOR UPDATE, no queue claims and no network calls inside a DB transaction.
// Use the exact same pending predicate and revision IDs as interactive reviews.
export async function pendingSignals(tx,key) {
  const {rows:[state]}=await tx.query(`
    WITH src AS (SELECT data FROM platform WHERE id=1),
         ads AS (SELECT ad FROM src, jsonb_array_elements(data->'ads') ad WHERE ad->>'status'='pending')
    SELECT
      (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id',u->'id','uid',u->'uid','role',u->'role','status',u->'status',
        'revision',u->'revision','sex',u->'sex','banned',u->'banned',
        'firstEntry',u->'firstEntry','photo',coalesce(u->>'photo','')<>'',
        'created',u->'created','submittedAt',u->'submittedAt',
        'accessRequestedAt',u->'accessRequestedAt','managerRequest',u->'managerRequest'
      )), '[]') FROM jsonb_array_elements(data->'users') u
       WHERE u->>'status'='pending' OR u ? 'accessRequestedAt' OR u ? 'managerRequest'
          OR u->>'id' IN (SELECT ad->>'owner' FROM ads)) AS users,
      (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id',ad->'id','owner',ad->'owner','until',ad->'until',
        'status',ad->'status','revision',ad->'revision',
        'created',ad->'created','submittedAt',ad->'submittedAt'
      )), '[]') FROM ads) AS ads
    FROM src`)
  return pending(state,null).map(({key:revision,kind,at,uid})=>{
    const row={key:revision,kind,at}
    if(/^[1-9]\d{0,15}$/.test(uid))
      row.skip=createHmac('sha256',key).update('yf-skip-v1\n'+uid).digest('hex')
    return row
  }).sort((a,b)=>a.at-b.at)
}

const fields=['clicks','starts','registrations','verified','payers']
const emptyRefs=()=>({links:0,active:0,clicks:0,starts:0,registrations:0,verified:0,payers:0,ok:false})
export async function referralAudit(tx){
  // Read only cohort members. No names, contact details or photo/video data.
  const {rows:links}=await tx.query('SELECT code,active FROM yf_tech_links')
  const result={...emptyRefs(),links:links.length,active:links.filter(r=>r.active).length}
  const to=Date.now()+1
  const {rows:[state]}=await tx.query(`
    WITH cohort AS (SELECT uid,stamp FROM yf_tech_starts WHERE stamp>=0 AND stamp<$1)
    SELECT
      (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'uid',u->'uid', 'created',u->'created', 'role',u->'role', 'banned',u->'banned',
        'illustratedDemo',u->'illustratedDemo','firstEntry',u->'firstEntry',
        'revision',coalesce(u->>'revision','')<>'','name',coalesce(u->>'name','')<>'',
        'sex',u->'sex', 'referralVerifiedAt',u->'referralVerifiedAt',
        'photo',coalesce(u->>'photo','')<>'', 'status',u->'status',
        'referralPaymentAt',u->'referralPaymentAt'
      )), '[]') FROM jsonb_array_elements(data->'users') u WHERE u->>'uid' IN (SELECT uid FROM cohort)) AS users,
      (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'uid',o->'uid','amount',o->'amount','status',o->'status','paid',o->'paid','plan',o->'plan'
      )), '[]') FROM jsonb_array_elements(data->'orders') o WHERE o->>'uid' IN (SELECT uid FROM cohort)) AS orders,
      (SELECT count(*) FROM cohort c WHERE NOT EXISTS (
         SELECT 1 FROM jsonb_array_elements(data->'users') u WHERE u->>'uid'=c.uid AND (
           (u->>'created')::bigint < c.stamp OR u->>'role' IS DISTINCT FROM 'user'
           OR u->>'banned'='true' OR u->>'illustratedDemo'='true'))) AS starts,
      (SELECT coalesce(sum(hits),0) FROM yf_tech_clicks WHERE day_start>=0 AND day_start<$1) AS clicks
    FROM platform WHERE id=1`,[to])
  const stats=await techStats(state,tx,links.map(l=>l.code),0,to)
  for(const row of stats)for(const field of fields)result[field]+=row[field]
  result.ok=stats.length===links.length && Number(state.clicks)===result.clicks &&
    Number(state.starts)===result.starts && stats.every(r=>r.registrations<=r.starts && r.verified<=r.starts && r.payers<=r.starts)
  return result
}

// Self-test the real PostgreSQL adapter, redirect handler, first-touch attribution
// and cohort calculations. This is only called on a dedicated, disposable connection.
export async function checkReferralIsolation(probe){
  await probe.query('BEGIN')
  try {
    await probe.query('SET LOCAL search_path TO pg_temp')
    await probe.query("SET LOCAL statement_timeout = '4s'")
    await probe.query("SET LOCAL idle_in_transaction_session_timeout = '10s'")
    await probe.query('CREATE TEMP TABLE yf_tech_links (code text PRIMARY KEY,owner_key text NOT NULL,active boolean NOT NULL) ON COMMIT DROP')
    await probe.query('CREATE TEMP TABLE yf_tech_clicks (code text,day_start bigint,hits bigint,PRIMARY KEY(code,day_start)) ON COMMIT DROP')
    await probe.query('CREATE TEMP TABLE yf_tech_starts (uid text PRIMARY KEY,code text,stamp bigint) ON COMMIT DROP')
    await probe.query('CREATE TEMP TABLE yf_events (uid text,action text) ON COMMIT DROP')
    const {rows:[guard]}=await probe.query(`SELECT count(*) AS n FROM pg_catalog.pg_class WHERE relnamespace=pg_catalog.pg_my_temp_schema()
      AND relpersistence='t' AND relkind='r' AND relname IN ('yf_tech_links','yf_tech_clicks','yf_tech_starts','yf_events')`)
    deny(Number(guard.n)===4)
    const s={users:[],orders:[]}
    const actor={role:'tech',id:'fixture',tg:'90000000001'}
    const links=Array.from({length:2},()=>({code:randomUUID().replaceAll('-','').slice(0,24),uid:actor.tg,active:true}))
    const report=async()=> (await control(fn=>fn(s,probe),{op:'refs',actor,links,from:0,to:Date.now()+1})).rows
    await report()
    const bot='Youfoundappbot'
    const redirect=async(code,method,agent)=>{
      let location
      await routeControl({method,headers:{'user-agent':agent}},{
        setHeader(){},writeHead(status,headers){deny(status===302);location=headers.Location},end(){}
      },probe,'/r/'+code,bot)
      deny(location==='https://t.me/'+bot+'?start=yf_'+code)
      return '/start '+new URL(location).searchParams.get('start')
    }
    await redirect(links[0].code,'HEAD','Browser')
    await redirect(links[1].code,'GET','TelegramBot')
    for(const [index,id,sex] of [[0,'90000000002','m'],[1,'90000000003','w']]) {
      const cmd=await redirect(links[index].code,'GET','Browser')
      deny(!await attachTech(s,probe,actor.tg,cmd))
      deny(await attachTech(s,probe,id,cmd))
      deny(!await attachTech(s,probe,id,cmd))
      deny(!await attachTech(s,probe,id,'/start yf_'+links[1-index].code))
      const p=person(s,id)
      Object.assign(p,{sex,name:'fixture',revision:'fixture',status:'approved'})
      if(sex==='m')p.referralPaymentAt=Date.now()
      else p.referralVerifiedAt=Date.now()
    }
    const rows=await report()
    const expected=[[1,1,1,0,1],[1,1,1,1,0]]
    deny(rows.length===2 && rows.every((r,i)=>r.code===links[i].code && fields.every((k,j)=>r[k]===expected[i][j])))
    return Object.fromEntries(fields.map(k=>[k,rows[0][k]+rows[1][k]]))
  } finally {await probe.query('ROLLBACK')}
}

export function startCenterRelay(tx) {
  const key=process.env.YF_CENTER_KEY
  let url
  try {url=new URL('/api',process.env.YF_CENTER_URL)}catch{return}
  if(!key||key.length<40||url.protocol!=='https:'||!url.hostname.endsWith('.chatgpt.site')||url.username||url.password)return
  let timer,stopped=false,round=0,audited=0,refs=emptyRefs(),previous='',cursor=0
  async function tick(){
    try{
      const list=await pendingSignals(tx,key)
      const now=Date.now()
      const audit=now-audited>=600000
      if(audit){
        refs=await referralAudit(tx).catch(()=>emptyRefs())
        if(refs.ok)audited=now
      }
      if(round>=3&&!list.length&&!previous&&!audit)return
      if(cursor>=list.length)cursor=0
      const items=list.slice(cursor,cursor+2000)
      const body=JSON.stringify({op:'signal',timestamp:Date.now(),nonce:randomUUID(),pending:list.length,items,refs})
      const signature=createHmac('sha256',key).update('yf-signal-v1\n'+body).digest('hex')
      const response=await fetch(url,{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(22000),
        headers:{'Content-Type':'application/json','X-YF':'1','X-YF-Signal':signature},body,
      })
      const res=response.ok&&await response.json()
      if(!res?.ok) {
        console.warn('Control Center signal retry',response.status)
        return
      }
      const totals={}
      for(const field of ['recipients','sent','failed','admins','mods','developer']){
        totals[field]=Number.isSafeInteger(res[field])&&res[field]>=0?res[field]:0
      }
      for(const kind of ['ad','payment','verify'])totals[kind]=list.filter(r=>r.kind===kind).length
      const signatureOfList=list.map(r=>r.key).join(',')
      if(round<3||audit||signatureOfList!==previous||totals.sent||totals.failed)
        console.info('Control Center signal OK',JSON.stringify({...totals,refs}))
      previous=signatureOfList
      cursor+=items.length
      round++
    }catch{console.warn('Control Center signal unavailable')}
    finally{if(!stopped)timer=setTimeout(tick,35000).unref()}
  }
  timer=setTimeout(tick,10000).unref()
  return ()=>{stopped=true;clearTimeout(timer)}
}
