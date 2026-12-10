import {makeBot} from './bot.mjs'
import {billing,webUser,login,logout} from './web.mjs'
import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {createHmac,timingSafeEqual,randomInt,randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
const {BOT_TOKEN,ADMIN_IDS,DB_PATH='duo.sqlite',PORT=3000,HOST='127.0.0.1'}=process.env
if(!BOT_TOKEN||!ADMIN_IDS?.match(/^\d+(,\d+)*$/))throw Error('Set BOT_TOKEN and ADMIN_IDS')
process.umask(0o077)
const db=new DatabaseSync(DB_PATH)
db.exec(`PRAGMA secure_delete=ON;
CREATE TABLE IF NOT EXISTS profiles(uid TEXT PRIMARY KEY,id TEXT UNIQUE,username TEXT,status TEXT,body TEXT,proof TEXT,code TEXT,reason TEXT,revision TEXT,submitted INTEGER);
CREATE TABLE IF NOT EXISTS likes(a TEXT,b TEXT,PRIMARY KEY(a,b));
CREATE TABLE IF NOT EXISTS challenges(uid TEXT PRIMARY KEY,code TEXT,expires INTEGER);`)
const pay=billing(db)
const bot=makeBot(db)
function alertProfile(id,text){
 const row=db.prepare('SELECT uid FROM profiles WHERE id=?').get(id)
 if(row)void bot.notify(row.uid,text)
}
const sql=q=>db.prepare(q)
function check(ok,message='Проверьте данные',status=400){if(!ok)throw Object.assign(Error(message),{status})}
const hmac=(key,msg)=>createHmac('sha256',key).update(msg).digest()
function auth(raw){
 const q=new URLSearchParams(raw),sig=Buffer.from(q.get('hash')||'','hex')
 q.delete('hash');q.sort()
 const hash=hmac(hmac('WebAppData',BOT_TOKEN),Array.from(q,([k,v])=>k+'='+v).join('\n'))
 const age=Date.now()/1000-Number(q.get('auth_date'))
 check(sig.length===32&&timingSafeEqual(hash,sig)&&age>=-60&&age<3600,'Откройте приложение заново через Telegram',401)
 const u=JSON.parse(q.get('user'))
 check(Number.isSafeInteger(u?.id)&&u.id>0,'Неверный аккаунт',401)
 return u
}
function field(v,max){check(typeof v==='string'&&v.trim()&&v.length<=max);return v.trim()}
function image(v){check(typeof v==='string'&&v.length<1300000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(v)&&v.length>300,'Загрузите фото JPEG');return v}
function challenge(uid){
 let c=sql('SELECT code FROM challenges WHERE uid=? AND expires>?').get(uid,Date.now())
 if(c)return c.code
 let code=String(randomInt(100000,1000000))
 sql('INSERT OR REPLACE INTO challenges VALUES(?,?,?)').run(uid,code,Date.now()+3600000)
 return code
}
const opposite=sex=>sex==='w'?'m':sex==='m'?'w':null
// A mutual pair is its own conversation, including matches made before this update.
db.exec(`
CREATE TABLE IF NOT EXISTS messages(
 id INTEGER PRIMARY KEY AUTOINCREMENT, sender TEXT NOT NULL, recipient TEXT NOT NULL,
 nonce TEXT NOT NULL, body TEXT NOT NULL, sent INTEGER NOT NULL, seen INTEGER,
 UNIQUE(sender,recipient,nonce));
CREATE INDEX IF NOT EXISTS conversation_history ON messages(sender,recipient,id);
CREATE VIEW IF NOT EXISTS chat_pairs AS
 SELECT a.id AS owner,b.id AS peer FROM likes l
 JOIN likes r ON r.a=l.b AND r.b=l.a
 JOIN visible a ON a.id=l.a JOIN visible b ON b.id=l.b
 WHERE json_extract(a.body,'$.sex')<>json_extract(b.body,'$.sex');
`)
function inbox(owner){
 return sql(`SELECT peer AS id,
  (SELECT count(*) FROM messages WHERE sender=peer AND recipient=owner AND seen IS NULL) unread,
  m.body AS preview,m.sent,m.sender=owner AS mine
  FROM chat_pairs LEFT JOIN messages m ON m.id=max(
    coalesce((SELECT max(id) FROM messages WHERE sender=owner AND recipient=peer),0),
    coalesce((SELECT max(id) FROM messages WHERE sender=peer AND recipient=owner),0))
  WHERE owner=? ORDER BY m.id DESC,peer`).all(owner)
}
function chat(owner,x){
 check(owner&&sql('SELECT 1 FROM chat_pairs WHERE owner=? AND peer=?').get(owner,x.id),'Чат доступен только при взаимной симпатии',403)
 const peer=x.id
 if(x.action==='send'){
  const body=field(x.text,2000)
  check(typeof x.nonce==='string'&&/^[a-zA-Z0-9_-]{8,80}$/.test(x.nonce))
  const inserted=sql('INSERT OR IGNORE INTO messages(sender,recipient,nonce,body,sent) VALUES(?,?,?,?,?)').run(owner,peer,x.nonce,body,Date.now())
  if(inserted.changes&&sql('SELECT count(*) n FROM messages WHERE sender=? AND recipient=? AND seen IS NULL').get(owner,peer).n===1)alertProfile(peer,'У вас новое сообщение в YouChoose.')
 }
 const before=x.before??Number.MAX_SAFE_INTEGER,after=x.after??0,seen=x.seen??0
 check([before,after,seen].every(n=>Number.isSafeInteger(n)&&n>=0))
 if(seen)sql('UPDATE messages SET seen=? WHERE sender=? AND recipient=? AND id<=? AND seen IS NULL').run(Date.now(),peer,owner,seen)
 const rows=sql(`SELECT id,body,sent,sender=? AS mine,seen FROM messages
  WHERE ((sender=? AND recipient=?) OR (sender=? AND recipient=?)) AND id<? AND id>?
  ORDER BY id ${after?'ASC':'DESC'} LIMIT 51`).all(owner,owner,peer,peer,owner,before,after)
 const more=rows.length>50
 rows.length=Math.min(50,rows.length)
 const readThrough=sql('SELECT max(id) AS n FROM messages WHERE sender=? AND recipient=? AND seen IS NOT NULL').get(owner,peer).n
 return {messages:after?rows:rows.reverse(),more,readThrough}
}

const view=p=>({...JSON.parse(p.body),id:p.id})
export function handle(raw,x){
 return account(auth(raw),x,false)
}
function account(u,x,web){
 const uid=String(u.id),admin=ADMIN_IDS.split(',').includes(uid),username=/^[a-zA-Z0-9_]{1,32}$/.test(u.username||'')?u.username:''
 const current=()=>sql('SELECT * FROM profiles WHERE uid=?').get(uid),old=current()
 if(old&&old.username!==username)sql('UPDATE profiles SET username=? WHERE uid=?').run(username,uid)
 if(x.action==='inbox')return {chats:old?inbox(old.id):[]}
 if(['thread','send'].includes(x.action))return chat(old?.id,x)
 if(x.action==='submit'){
  check(username,'Добавьте имя пользователя в Telegram и откройте приложение заново')
  check(old?.status!=='pending'&&x.consent===true)
  check(challenge(uid)===x.code,'Код устарел. Откройте приложение заново и повторите проверку.')
  check(Number.isInteger(x.age)&&x.age>=18&&x.age<=110&&['w','m'].includes(x.sex))
  const allowed=['Разовые встречи','Содержание']
  check(Array.isArray(x.goals)&&x.goals.length>0&&x.goals.length<=allowed.length&&new Set(x.goals).size===x.goals.length&&x.goals.every(g=>allowed.includes(g)),'Выберите один или оба формата знакомства')
  const body={name:field(x.name,32),city:field(x.city,50),bio:field(x.bio,500),age:x.age,sex:x.sex,goals:allowed.filter(g=>x.goals.includes(g)),photo:image(x.photo)}
  sql('INSERT OR REPLACE INTO profiles VALUES(?,?,?,?,?,?,?,?,?,?)').run(uid,old?.id||randomUUID(),username,'pending',JSON.stringify(body),image(x.proof),x.code,'',randomUUID(),Date.now())
  sql('DELETE FROM challenges WHERE uid=?').run(uid)
  for(const mod of ADMIN_IDS.split(','))if(mod!==uid)void bot.notify(mod,'Новая заявка в разделе «Модерация».')
 }else if(x.action==='review'){
  check(admin, 'Нет доступа',403)
  check(typeof x.accept==='boolean')
  const result=sql("UPDATE profiles SET status=?,reason=?,proof=NULL,code=NULL WHERE id=? AND uid<>? AND revision=? AND status='pending'").run(x.accept?'approved':'rejected',x.accept?'':field(x.reason,250),x.id,uid,x.revision)
  check(result.changes,'Заявка уже обработана или принадлежит вам',409)
  alertProfile(x.id,x.accept?'Ваша анкета одобрена. Проверьте статус доступа в YouChoose.':'Анкету нужно исправить. Откройте YouChoose, чтобы узнать причину.')
 }else if(x.action==='like'){
  check(pay.active(uid),'Доступ закрыт',403)
  check(typeof x.value==='boolean'&&x.id!==old.id&&sql("SELECT 1 FROM visible WHERE id=? AND json_extract(body,'$.sex')=?").get(x.id,opposite(view(old).sex)))
  const change=sql(x.value?'INSERT OR IGNORE INTO likes VALUES(?,?)':'DELETE FROM likes WHERE a=? AND b=?').run(old.id,x.id)
  if(change.changes&&x.value&&sql('SELECT 1 FROM chat_pairs WHERE owner=? AND peer=?').get(old.id,x.id)){
   for(const id of [old.id,x.id])alertProfile(id,'У вас взаимная симпатия! Откройте раздел «Чаты» в YouChoose.')
  }
 }else if(x.action==='delete'){
  sql('DELETE FROM bot_preferences WHERE uid=?').run(uid)
  if(old)sql('DELETE FROM messages WHERE sender=? OR recipient=?').run(old.id,old.id)
  if(old)sql('DELETE FROM likes WHERE a=? OR b=?').run(old.id,old.id)
  sql('DELETE FROM profiles WHERE uid=?').run(uid)
  sql('DELETE FROM challenges WHERE uid=?').run(uid)
 }else check(x.action==='read')
 const p=current(),me=p?{...view(p),status:p.status,reason:p.reason}:null
 const access=!!pay.active(uid)
 const people=access?sql(`SELECT id,body,username,
 EXISTS(SELECT 1 FROM likes WHERE a=? AND b=id) liked,
 EXISTS(SELECT 1 FROM likes WHERE a=id AND b=?) incoming
 FROM visible WHERE uid<>? AND json_extract(body,'$.sex')=? ORDER BY submitted DESC`).all(p.id,p.id,uid,opposite(me.sex)).map(r=>({...view(r),liked:!!r.liked,incoming:!!(r.liked&&r.incoming),username:r.liked&&r.incoming?r.username:undefined})):[]
 const queue=admin?sql("SELECT * FROM profiles WHERE status='pending' AND uid<>? ORDER BY submitted").all(uid).map(r=>({...view(r),proof:r.proof,code:r.code,revision:r.revision})):[]
 return {loaded:true,admin,me,people,queue,access,chats:access?inbox(p.id):[],billing:web?pay.info(uid):null,code:challenge(uid)}
}
const files=new Map([['/',['text/html',readFileSync('dist/index.html','utf8').replace('<!--telegram-->','<script id="telegram" src="https://telegram.org/js/telegram-web-app.js"></script>')]],['/app.js',['text/javascript',readFileSync('dist/app.js')]],['/style.css',['text/css',readFileSync('dist/style.css')]]])
files.set('/youchoose.jpg',['image/jpeg',readFileSync('dist/youchoose.jpg')])
files.set('/mini',files.get('/'))
files.set('/', ['text/html',readFileSync('dist/index.html','utf8').replace('<!--telegram-->','<meta id="telegram" name="mode" content="web">')])
export const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 const url=new URL(req.url,'https://local.invalid')
 if(req.method==='GET'&&['/login','/callback'].includes(url.pathname)){
  try{return await login(req,res,url)}catch{res.writeHead(401,{'Content-Type':'text/html; charset=utf-8'});return res.end('Не удалось войти. Проверьте настройку Telegram Login. <a href="/">Вернуться</a>')}
 }
 if(req.method==='GET'&&files.has(url.pathname)){
  if(url.pathname!=='/mini')res.setHeader('X-Frame-Options','DENY')
  const [type,data]=files.get(url.pathname);res.setHeader('Content-Type',type+'; charset=utf-8');return res.end(data)
 }
 if(req.method!=='POST'||!['/api','/web/api'].includes(req.url)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type','application/json')
 try{
  const web=req.url==='/web/api',u=web?webUser(req):auth(req.headers.authorization)
  let chunks=[],size=0
  for await(const chunk of req){size+=chunk.length;check(size<=2800000,'Уменьшите фото',413);chunks.push(chunk)}
  let x=JSON.parse(Buffer.concat(chunks).toString())
  if(web&&x.action==='logout')return logout(req,res)
  const buy=x.action==='invoice'
  check(!buy||web,'Недоступно',403)
  let delayed=false
  try{await pay.sync(String(u.id),buy)}catch(e){if(buy)throw e;delayed=true}
  res.end(JSON.stringify({...account(u,buy?{action:'read'}:x,web),delayed}))
 }catch(e){res.statusCode=e.status||400;res.end(JSON.stringify({error:e.status?e.message:'Ошибка запроса'}))}
})
if(process.env.NODE_ENV!=='test'){
 server.listen(Number(PORT),HOST)
 if(process.env.BOT_ENABLED!=='false')void bot.run().catch(()=>console.error('Check Telegram bot configuration'))
 // Refresh outstanding invoices even after the customer closes the checkout.
 let sweeping=false
 setInterval(async()=>{
  if(sweeping)return
  sweeping=true
  try{
   for(const {uid} of sql("SELECT DISTINCT uid FROM orders WHERE status IN ('pending','hold','paid')").all()){
    try{await pay.sync(uid)}catch{console.warn('Invoice sync failed. Will retry.')}
   }
  }finally{sweeping=false}
 },60000).unref()
}
