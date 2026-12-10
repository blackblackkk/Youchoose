import {randomBytes,createHash,verify,createPublicKey} from 'node:crypto'
const {ORIGIN,TG_CLIENT_SECRET,BOT_TOKEN,MERCHANT,PAY_KEY,PRICE_USDT}=process.env
const client_id=BOT_TOKEN.split(':')[0],issuer='https://oauth.telegram.org',redirect_uri=ORIGIN+'/callback'
const random=()=>randomBytes(32).toString('base64url')
const digest=s=>createHash('sha256').update(s).digest('base64url')
const sessions=new Map(),flows=new Map()
const cookie=(req,k)=>req.headers.cookie?.split(/; */).find(v=>v.startsWith('__Host-'+k+'='))?.split('=')[1]
function set(res,k,v,age){res.setHeader('Set-Cookie','__Host-'+k+'='+v+'; Max-Age='+age+'; Secure; HttpOnly; SameSite=Lax; Path=/')}
function ensure(ok,message='Ошибка авторизации',status=401){if(!ok)throw Object.assign(Error(message),{status})}
const redirect=(res,url)=>{res.writeHead(303,{Location:url});res.end()}
setInterval(()=>{for(const map of [sessions,flows])for(const [k,v] of map)if(v.until<Date.now())map.delete(k)},60000).unref()
export function webUser(req){
 ensure(req.headers.origin===ORIGIN&&req.headers['content-type']==='application/json')
 const s=sessions.get(digest(cookie(req,'sid')||''))
 ensure(s&&s.until>Date.now())
 return s.user
}
export async function identity(jwt,keys){
 const parts=jwt.split('.')
 ensure(parts.length===3)
 const [h,p]=parts.slice(0,2).map(s=>JSON.parse(Buffer.from(s,'base64url')))
 const k=keys.find(k=>k.kid===h.kid)
 ensure(k&&(!k.alg||k.alg===h.alg)&&((h.alg==='RS256'&&k.kty==='RSA')||(h.alg==='EdDSA'&&k.crv==='Ed25519')||(h.alg==='ES256'&&k.crv==='P-256')||(h.alg==='ES256K'&&k.crv==='secp256k1')))
 ensure(verify(h.alg==='EdDSA'?null:'sha256',Buffer.from(parts.slice(0,2).join('.')),{key:createPublicKey({key:k,format:'jwk'}),dsaEncoding:'ieee-p1363'},Buffer.from(parts[2],'base64url')))
 const now=Date.now()/1000,id=Number(p.id)
 ensure(p.iss===issuer&&String(p.aud)===client_id&&p.exp>now&&p.iat<=now+60&&p.iat>now-900&&p.sub&&Number.isSafeInteger(id)&&id>0)
 return {id,username:p.preferred_username}
}
export async function login(req,res,url){
 if(url.pathname==='/login'){
  ensure(TG_CLIENT_SECRET&&ORIGIN?.startsWith('https://'),'Вход через Telegram пока не настроен',503)
  const state=random(),code_verifier=random()
  flows.set(state,{code_verifier,until:Date.now()+600000})
  set(res,'state',state,600)
  return redirect(res,issuer+'/auth?'+new URLSearchParams({client_id,redirect_uri,response_type:'code',scope:'openid profile',state,code_challenge:digest(code_verifier),code_challenge_method:'S256'}))
 }
 const state=url.searchParams.get('state'),code=url.searchParams.get('code'),f=flows.get(state)
 ensure(f&&f.until>Date.now()&&cookie(req,'state')===state&&code)
 flows.delete(state)
 const token=await fetch(issuer+'/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(client_id+':'+TG_CLIENT_SECRET).toString('base64')},body:new URLSearchParams({grant_type:'authorization_code',code,redirect_uri,client_id,code_verifier:f.code_verifier}),signal:AbortSignal.timeout(10000)})
 ensure(token.ok)
 const {id_token}=await token.json()
 const {keys}=await (await fetch(issuer+'/.well-known/jwks.json',{signal:AbortSignal.timeout(10000)})).json()
 const user=await identity(id_token,keys),sid=random()
 sessions.delete(digest(cookie(req,'sid')||''))
 sessions.set(digest(sid),{user,until:Date.now()+3600000})
 set(res,'sid',sid,3600);redirect(res,'/')
}
export function logout(req,res){sessions.delete(digest(cookie(req,'sid')||''));set(res,'sid','',0);res.end('{}')}
const amount=s=>/^\d{1,10}(\.\d{1,18})?$/.test(String(s))?BigInt(String(s).split('.')[0]+(String(s).split('.')[1]||'').padEnd(18,'0')):-1n
export const price=MERCHANT&&PAY_KEY&&amount(PRICE_USDT)>0n?PRICE_USDT:null
async function provider(method,payload){
 const body=JSON.stringify(payload)
 const sign=createHash('md5').update(Buffer.from(body).toString('base64')+PAY_KEY).digest('hex')
 const r=await fetch('https://api.cryptomus.com/v1/payment'+method,{method:'POST',headers:{merchant:MERCHANT,sign,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(10000),redirect:'error'})
 const data=await r.json()
 ensure(r.ok&&data.state===0&&data.result,'Платёжный сервис временно недоступен',503)
 return data.result
}
export function billing(db,api=provider){
 db.exec(`CREATE TABLE IF NOT EXISTS orders(oid TEXT PRIMARY KEY,uid TEXT,amount TEXT,invoice TEXT UNIQUE,url TEXT,status TEXT,checked INTEGER);
 CREATE INDEX IF NOT EXISTS by_owner ON orders(uid,status);
 CREATE UNIQUE INDEX IF NOT EXISTS one_open ON orders(uid) WHERE status IN ('new','pending');
 CREATE VIEW IF NOT EXISTS visible AS SELECT * FROM profiles p WHERE status='approved' AND
 (json_extract(body,'$.sex')='w' OR EXISTS(SELECT 1 FROM orders o WHERE o.uid=p.uid AND o.status='paid'));`)
 const q=s=>db.prepare(s),active=uid=>q("SELECT 1 FROM visible WHERE uid=?").get(uid)
 const current=uid=>q("SELECT * FROM orders WHERE uid=? AND status IN ('paid','pending','new','hold') ORDER BY rowid DESC LIMIT 1").get(uid)
 const running=new Map()
 async function update(uid,buy){
  let o=current(uid)
  if(buy){
   const p=q("SELECT body FROM profiles WHERE uid=? AND status='approved'").get(uid)
   ensure(p&&JSON.parse(p.body).sex==='m'&&!active(uid),'Оплата недоступна',403)
   ensure(price,'Приём оплаты ещё не настроен',503)
   if(!o){
    q("INSERT INTO orders VALUES(?,?,?,NULL,NULL,'new',0)").run(randomBytes(16).toString('hex'),uid,price)
    o=current(uid)
   }
  }
  if(!o||!MERCHANT||!PAY_KEY)return
  if(o.status==='new'&&!buy)return
  if(Date.now()-o.checked<(o.status==='paid'?3600000:4000))return
  const created=o.status==='new'
  const r=created?await api('',{order_id:o.oid,amount:o.amount,currency:'USDT',accuracy_payment_percent:0,url_return:ORIGIN+'/',url_success:ORIGIN+'/'}):await api('/info',{uuid:o.invoice})
  ensure(r.order_id===o.oid&&r.uuid&&(!o.invoice||r.uuid===o.invoice)&&r.currency==='USDT'&&amount(r.amount)===amount(o.amount),'Счёт не прошёл проверку',409)
  const url=r.url||o.url
  ensure(url&&new URL(url).protocol==='https:','Ошибка ссылки на счёт',409)
  const s=r.status||r.payment_status
  let status='pending'
  if(['paid','paid_over'].includes(s))status=r.payer_currency==='USDT'&&amount(r.payment_amount)>=amount(o.amount)?'paid':'hold'
  else if(['cancel','fail','system_fail','refund_paid'].includes(s))status='closed'
  else if(['wrong_amount','locked','refund_process','refund_fail'].includes(s))status='hold'
  q('UPDATE orders SET status=?,invoice=?,url=?,checked=? WHERE oid=?').run(status,r.uuid,url,Date.now(),o.oid)
 }
 async function sync(uid,buy=false){
  if(running.has(uid))await running.get(uid)
  if(running.has(uid))return running.get(uid)
  const task=update(uid,buy).finally(()=>running.delete(uid))
  running.set(uid,task);return task
 }
 return {active,sync,info(uid){const o=current(uid);return {price:o?.amount||price,status:o?.status,url:o?.status==='pending'?o.url:null}}}
}
