import {createHash, createHmac, timingSafeEqual, randomUUID} from 'node:crypto'
import {applicantTelegram, baseOptions, run, day} from './dist/core.js'
import {dropPhoto} from './media.mjs'
import {setupTech, saveLinks, techClick, techStats} from './tech-refs.mjs'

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
  const tariffs = baseOptions(s.settings)
  const add = (kind,u,revision,at,ad) => {
    if (!u || u.banned || u.uid===actor.tg || !revision) return
    const key = digest([kind,ad?.id || u.id,revision].join('/'))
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
        dto.price30=tariffs[0].price
        dto.price90=tariffs[1].price
      }
    }
    items.push({dto,u,ad,revision})
  }
  for(const u of s.users) {
    if(u.status==='pending') add('verify',u,u.revision,u.submittedAt || u.created)
    const at = u.accessRequestedAt || u.managerRequest
    if(u.role==='user' && u.sex==='m' && at>0) add('payment',u,at,at)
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
      code:dto.paymentCode, amount:x.amount,days:x.days,renew:dto.renew,start:u.base-day*x.days,end:u.base,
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
    deny(Array.isArray(x.links) && x.links.length<=200 && x.links.every(l=>validLink(l?.code)))
    if(!manager) deny(x.links.length===1 && x.links[0].uid===actor.tg && x.links[0].active===true)
    return tx(async(s,db)=>{
      await saveLinks(db,x.links)
      const rows=await techStats(s,db,x.links.map(l=>l.code),x.from,x.to)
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

