import {setTimeout as wait} from 'node:timers/promises'

async function telegram(method,body){
 const res=await fetch('https://api.telegram.org/bot'+process.env.BOT_TOKEN+'/'+method,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
  signal:AbortSignal.timeout(45000),redirect:'error'
 })
 const data=await res.json()
 if(!data.ok)throw Object.assign(Error('Telegram API'),{code:data.error_code,delay:data.parameters?.retry_after})
 return data.result
}

export function makeBot(db,api=telegram){
 db.exec('CREATE TABLE IF NOT EXISTS bot_preferences(uid TEXT PRIMARY KEY,enabled INTEGER)')
 const url=(process.env.ORIGIN||'').replace(/\/$/,'')+'/mini'
 const button={text:'Открыть YouChoose',web_app:{url}}
 const commands=Object.entries({start:'Открыть YouChoose',status:'Статус анкеты',on:'Включить уведомления',off:'Выключить уведомления',id:'Мой Telegram ID',help:'Помощь'}).map(([command,description])=>({command,description}))
 const send=(uid,text)=>api('sendMessage',{chat_id:uid,text,reply_markup:{inline_keyboard:[[button]]}})
 function preference(uid,on){
  db.prepare('INSERT OR REPLACE INTO bot_preferences VALUES(?,?)').run(uid,Number(on))
 }
 function status(uid){
  const p=db.prepare('SELECT status FROM profiles WHERE uid=?').get(uid)
  if(!p)return 'Создайте анкету и отправьте селфи на проверку.'
  if(p.status==='pending')return 'Анкета на проверке у модератора.'
  if(p.status==='rejected')return 'Анкету нужно исправить. Причина указана в приложении.'
  return db.prepare('SELECT 1 FROM visible WHERE uid=?').get(uid)?'Анкета опубликована. Вам доступны знакомства и чаты.':'Анкета одобрена. Доступ пока не активирован.'
 }
 async function receive(m){
  if(m?.chat?.type!=='private'||!m.from?.id||m.from.id!==m.chat.id||!m.text)return
  const uid=String(m.from.id),cmd=m.text.split(/[\s@]/)[0]
  let text
  if(cmd==='/start')text='Добро пожаловать в YouChoose! 18+\n\nЗдесь каждый проходит ручную проверку. Выберите формат знакомства и отмечайте тех, кто вам понравился. При взаимной симпатии откроется личный чат.\n\n'+status(uid)+'\n\n/on — включить уведомления о проверке, парах и сообщениях.\n/off — отключить.'
  else if(cmd==='/status')text=status(uid)
  else if(cmd==='/id')text='Ваш Telegram ID — '+uid
  else if(cmd==='/on'||cmd==='/off'){
   preference(uid,cmd==='/on')
   text=cmd==='/on'?'Уведомления включены. Текст переписки останется в приложении.':'Уведомления выключены.'
  }else text='Откройте YouChoose для знакомства и переписки.\n/status — проверить анкету\n/on — включить уведомления\n/off — отключить\n/id — узнать свой ID'
  await send(uid,text)
 }
 async function notify(uid,text){
  if(!db.prepare('SELECT enabled FROM bot_preferences WHERE uid=?').get(uid)?.enabled)return
  try{await send(uid,text)}catch(e){if(e.code===403)preference(uid,false);console.warn('Telegram notification failed',e.code||'network')}
 }
 async function run(){
  if(!url.startsWith('https://'))throw Error('Set HTTPS ORIGIN')
  let offset=0,ready=false
  for(;;){
   try{
    if(!ready){
     if((await api('getWebhookInfo',{})).url){console.error('Existing webhook detected. Polling disabled.');return}
     await api('setMyCommands',{commands})
     await api('setChatMenuButton',{menu_button:{type:'web_app',...button}})
     ready=true
     console.log('YouChoose Telegram bot ready')
    }
    const updates=await api('getUpdates',{offset,timeout:30,allowed_updates:['message']})
    for(const u of updates){
     try{await receive(u.message)}catch(e){if(e.code!==403)throw e}
     offset=u.update_id+1
    }
   }catch(e){console.warn('Telegram polling failed',e.code||'network');await wait(1000*(e.delay||10))}
  }
 }
 return {receive,notify,run}
}
