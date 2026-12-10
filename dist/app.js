const $=s=>document.querySelector(s),d=$('dialog'),tg=window.Telegram?.WebApp,live=!!document.querySelector('#telegram'),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const paths={chat:'M21 11.5a9 9 0 0 1-13 8L3 21l1.5-5A9 9 0 1 1 21 11.5Z',heart:'M20.7 5.9a5.5 5.5 0 0 0-7.8 0L12 7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.7-8.3a5.5 5.5 0 0 0 0-7.8Z',grid:'M4 3h5v7H3V4zM15 3h6v7h-6zM3 15h6v6H3zM15 15h6v6h-6z',pair:'M16 21v-2a6 6 0 0 0-6-6H8a6 6 0 0 0-6 6v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4q6 3 0 7m1 3q4 1 4 7',pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',filter:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',down:'m6 9 6 6 6-6',x:'m6 6 12 12M18 6 6 18'}
const ic=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const badge='<svg viewBox="0 0 24 24" aria-label="Анкета проверена"><path fill="#409eff" d="M12 0l3 2 4 .6 1.5 3.6L23 9l-.6 3.5.6 3.1-3 2.8-1.3 3.1-3.8.6L12 24l-3-1.9-3.8-.6L4 18.4 1 15.6l.6-3.1L1 9l2.5-2.8L5 2.6 9 2Z"/><path d="m7 12 3.3 3.3 6.7-7" fill="none" stroke="white" stroke-width="2.4" stroke-linejoin="round"/></svg>'
const logo='<img src="/youchoose.jpg" alt="YouChoose">'
const goals=['Разовые встречи','Содержание'],tabs=['Знакомства','Симпатии','Пары','Чаты'],cities=['Санкт-Петербург','Москва','Казань','Сочи']
const people=[3,4,8,11,18,13,12,15,5,7,1,2].map((id,i)=>({id:String(id),photo:'/img/'+id+'.jpg',name:'Алиса Максим София Артём Даниил Ева Михаил Анна Майя Илья Ника Роман'.split(' ')[i],age:[25,29,24,31,27,26,32,28,25,30,27,33][i],city:cities[[0,1,0,2,1,3,0,1,2,1,0,3][i]],sex:'wmwmmwmwwmwm'[i],goals:i%3===0?[...goals]:[goals[i%3-1]],bio:['Люблю маленькие кофейни, плёночные камеры и долгие прогулки у воды.','По выходным играю в теннис и ищу новые маршруты для поездок.','Давай обменяемся любимыми треками и сходим на концерт?','Готовлю пасту, много читаю. Буду рад компании для прогулок.'][i%4],liked:false,incoming:i===0||i===3}))
let state={admin:true,me:{...people[1],id:'me',name:'Алексей',photo:'/img/14.jpg',status:'approved'},people,queue:[{...people[0],id:'demo',name:'Вера',photo:'/img/9.jpg',proof:'/img/9.jpg',code:'пример'}]},page=0,f={},draft={},busy=false
const web=location.pathname!='/mini'&&(!live||!!document.querySelector('meta#telegram'))
let demoPaid=true
const ok=()=>state.me?.status==='approved'&&(live?state.access:state.me.sex==='w'||demoPaid),match=p=>p.liked&&p.incoming
function toast(t){let o=$('output');(d.open?d:document.body).append(o);o.hidden=false;o.textContent=t;clearTimeout(window.timer);window.timer=setTimeout(()=>o.hidden=true,3200)}
function closeBox(){room=null;d.classList.remove('chat');if(d.contains($('output')))document.body.append($('output'));d.close();d.innerHTML=''}
function modal(html){closeBox();d.innerHTML='<button class="close" aria-label="Закрыть" onclick="closeBox()">'+ic('x')+'</button>'+html;d.showModal();d.scrollTop=0}
d.oncancel=e=>{e.preventDefault();closeBox()}
const btn=(t,fn,c='')=>'<button class="'+c+'" onclick="'+fn+'">'+t+'</button>'
function go(i){if(live)refresh();page=i;closeBox();render();scrollTo(0,0)}
function candidates(){
 if(!ok())return []
 const sex=state.me.sex==='w'?'m':state.me.sex==='m'?'w':null
 return state.people.filter(p=>sex&&p.sex===sex)
}
function render(){
 let m=state.me
 $('header').innerHTML='<div>'+btn(logo,'go(0)','brand')+(ok()?'<nav>'+tabs.map((t,i)=>btn(ic(['grid','heart','pair','chat'][i])+t+(i===3?countBadge():''),'go('+i+')',page===i?'on':'')).join('')+'</nav>':'')+btn((live?'':'Демо')+(m?.photo?'<img class="avatar" alt="" src="'+m.photo+'">':' Профиль')+ic('down'),'menu()','account')+'</div>'
 if(!ok())return gate()
 if(page===3)return showInbox()
 let list=candidates().filter(p=>page===2?match(p):page===1?p.liked:(!f.city||p.city.toLowerCase().includes(f.city.toLowerCase()))&&(!f.goals?.length||f.goals.some(g=>formats(p).includes(g)))&&p.age>=(+f.min||18)&&p.age<=(+f.max||110))
 const title='<h1>'+tabs[page]+'</h1>'
 $('main').innerHTML=(page===0?'<div class="bar">'+title+btn(ic('filter')+'<span>Фильтры</span>'+(Object.values(f).some(v=>v?.length)?' •':''),'filters()','filter')+'</div>':title+'<p class="muted">'+(page===1?'Анкеты, которым вы поставили сердечко.':'Здесь появляются взаимные симпатии.')+'</p>')+(list.length?'<div class="grid">'+list.map(p=>'<article class="card"><button class="open" onclick="detail(\''+p.id+'\')"><img class="cover" alt="" src="'+p.photo+'"><span class="shade"></span><span class="caption"><span class="name"><span>'+esc(p.name)+', '+p.age+'</span>'+badge+'</span><span class="city">'+ic('pin')+esc(p.city)+'</span>'+tags(p)+'</span></button><button aria-label="Симпатия" aria-pressed="'+p.liked+'" class="like '+(p.liked?'liked':'')+'" onclick="like(\''+p.id+'\')">'+ic('heart')+'</button></article>').join('')+'</div>':'<div class="empty">'+['Подходящих анкет пока нет','Вы пока никому не поставили сердечко','Взаимных симпатий пока нет'][page]+'<p>'+btn(page?'К знакомствам':'Сбросить фильтры','f={};go(0)','soft')+'</p></div>')
}
function detail(id){let p=candidates().find(x=>x.id===id);if(!p)return
 modal('<img class="hero" src="'+p.photo+'"><div class="name">'+esc(p.name)+', '+p.age+badge+'</div><p>'+esc(p.city)+'</p>'+tags(p)+'<p>'+esc(p.bio)+'</p><div class="stack">'+(match(p)?'<strong>У вас взаимная симпатия!</strong>'+btn(ic('chat')+'Открыть чат',"openChat('"+id+"')",'primary')+(live&&p.username?'<a class="soft" href="https://t.me/'+p.username+'" target="_blank" rel="noopener">Написать в Telegram</a>':'<small>Контакт пока недоступен.</small>'):'')+btn(ic('heart')+(p.liked?'Убрать симпатию':'Нравится'),"like('"+id+"',true)",p.liked?'soft':'primary')+'</div>')}
async function like(id,inside){let p=candidates().find(x=>x.id===id);if(!p)return
 if(live){if(!await call('like',{id,value:!p.liked}))return}else p.liked=!p.liked
 render();if(match(candidates().find(x=>x.id===id)||{}))openChat(id);else if(inside)detail(id)}
const input=(label,key,v='',attrs='')=>'<label>'+label+'<input name="'+key+'" value="'+esc(v)+'" '+attrs+'></label>'
const select=(label,key,opts,v)=>'<label>'+label+'<select name="'+key+'">'+opts.map(o=>'<option value="'+esc(o[0])+'" '+(o[0]===v?'selected':'')+'>'+o[1]+'</option>').join('')+'</select></label>'
function formats(p){return goals.filter(g=>Array.isArray(p?.goals)&&p.goals.includes(g))}
function tags(p){return '<span class="formats">'+formats(p).map(g=>'<span class="tag">'+g+'</span>').join('')+'</span>'}
function choices(p,filter=false){
 const selected=formats(p)
 return '<fieldset class="choices"><legend>Формат знакомства</legend><small>'+(filter?'Подойдёт любой из отмеченных вариантов. Без выбора показываются все анкеты.':'Выберите один или оба варианта.')+'</small>'+goals.map(g=>'<label><input type="checkbox" name="goals" value="'+g+'" '+(selected.includes(g)?'checked':'')+'>'+g+'</label>').join('')+'</fieldset>'
}
function filters(){modal('<h2>Фильтры</h2><form class="stack" onsubmit="event.preventDefault();let v=Object.fromEntries(new FormData(this));if(+v.min>(+v.max||110))return toast(\'Проверьте возраст\');v.goals=new FormData(this).getAll(&quot;goals&quot;);f=v;go(0)">'+input('Город','city',f.city,'placeholder="Любой"')+'<div class="pair">'+input('Возраст от','min',f.min,'type="number" min="18" max="110" placeholder="18"')+input('До','max',f.max,'type="number" min="18" max="110" placeholder="110"')+'</div>'+choices(f,true)+'<button class="primary">Применить</button></form><div class="stack">'+btn('Сбросить','f={};go(0)')+'</div>')}
async function menu(){if(live&&!await call('read'))return;render();let m=state.me;modal('<h2>'+(live?'Мой профиль':'Демо YouChoose')+'</h2><div class="stack">'+(ok()?'<div class="row"><img class="avatar" src="'+m.photo+'">'+esc(m.name)+', '+m.age+badge+'</div><small>'+esc(m.city)+'</small>'+tags(m)+'<p>'+esc(m.bio)+'</p>'+btn('Изменить анкету','edit()','soft'):'')+(state.admin?btn('Модерация · '+state.queue.length,'review()','soft'):'')+(!live?'<small>Вымышленные анкеты. Изменения действуют до перезагрузки. Для теста используйте примеры фото.</small>'+'<a class="soft" href="/?as=woman">Демо от лица женщины</a><a class="soft" href="/">Демо от лица мужчины</a>'+btn('Вход для мужчины · сайт','demoEntry()','primary')+btn('Пройти регистрацию','state.me=null;demoPaid=false;go(0)','soft')+btn('Начать демо заново','location.reload()'):'')+(web&&live?btn('Выйти','signOut()'):'')+(m?btn('Удалить анкету','removeMe()','danger'):'')+'</div>')}
async function removeMe(){if(!confirm('Удалить анкету, фотографии и все симпатии?'))return;if(live){if(!await call('delete'))return}else{state.me=null;state.queue=state.queue.filter(p=>p.id!=='me')}go(0)}
function demoEntry(){state.me={...people[1],id:'me',status:'approved'};demoPaid=false;go(0)}
function signIn(){
 closeBox();state={}
 $('header').innerHTML='<div><span class="brand">'+logo+'</span></div>'
 $('main').innerHTML='<section class="panel stack"><span class="tag">YouChoose · 18+</span><h2>Знакомства с проверкой анкет</h2><p>Войдите с тем же аккаунтом Telegram. Анкета, симпатии и пары доступны на всех устройствах.</p><a class="primary" href="/login">Войти через Telegram</a><small>Для женщин участие бесплатно. Для мужчин действует разовый взнос после одобрения анкеты.</small></section>'
}
async function signOut(){await fetch('/web/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});location.replace('/')}
async function invoice(){if(!live){demoPaid=true;go(0);toast('Демо · Доступ открыт без списания');return}
 if(await call('invoice'))render()}
function accessGate(){
 let b=state.billing||{},payButton=!live?btn('Имитировать оплату','invoice()','primary'):b.status==='hold'?'<p>Платёж требует проверки. Не переводите средства повторно.</p>':b.url?'<a class="primary" href="'+esc(b.url)+'">Открыть счёт в USDT</a>':b.price?btn('Создать счёт в USDT','invoice()','primary'):'<small>Приём платежей пока не настроен.</small>'
 $('main').innerHTML='<section class="panel stack"><span class="tag">✓ Анкета одобрена</span><h2>'+(web?'Доступ к YouChoose':'Доступ пока не активирован')+'</h2>'+(web?'<p>Разовый взнос открывает каталог и публикует вашу анкету. С сайта и в Telegram можно войти с одним аккаунтом.</p><h2>'+(live?(b.price?esc(b.price)+' USDT':''):'Демо · 50 USDT')+'</h2><small>Без подписки и повторных списаний. '+(live?'Доступ откроется после подтверждения перевода.':'Цена для примера. Деньги не списываются.')+'</small>'+payButton:'<p>После активации доступа анкета появится в каталоге. Повторная проверка не потребуется.</p>')+(state.delayed?'<small>Статус временно недоступен. Повторите проверку позже.</small>':'')+btn('Обновить статус','refresh()','soft')+'</section>'
}
function gate(){if(state.me?.status==='approved')return accessGate();let m=state.me,p=m?.status==='pending',r=m?.status==='rejected'
 $('main').innerHTML='<section class="panel stack"><span class="tag">YouChoose · 18+</span><h2>'+(p?'Анкета на проверке':r?'Нужно исправить заявку':'Знакомства с проверкой анкет')+'</h2><p>'+(p?'Модератор сравнит ваше селфи с фотографией анкеты. После одобрения анкета появится в каталоге.':r?esc(m.reason):'Заполните анкету и сделайте селфи с кодом. Доступ к знакомствам откроется после ручной проверки.')+'</p>'+btn(p?'Обновить статус':r?'Исправить анкету':'Создать анкету',p?'refresh()':'edit()','primary')+(state.admin?btn('Открыть модерацию','review()','soft'):'')+'</section>'}
function edit(){let m=state.me||{};draft={photo:m.photo,code:state.code||'4821'}
 modal('<h2>Ваша анкета</h2><form class="stack" onsubmit="step(event)"><small>Шаг 1 из 2 · После изменения анкета снова пройдёт проверку.'+(web?' Для женщин вход бесплатный. Для мужчин — разовый взнос после одобрения.':'')+'</small>'+input('Имя','name',m.name,'required maxlength="32"')+input('Возраст','age',m.age,'type="number" required min="18" max="110"')+select('Пол','sex',[['w','Женщина'],['m','Мужчина']],m.sex)+input('Город','city',m.city,'required maxlength="50"')+choices(m)+'<label>О себе<textarea name="bio" required maxlength="500">'+esc(m.bio)+'</textarea></label><label>Фото для анкеты<input type="file" accept="image/*" name="pic" '+(live&&!m.photo?'required':'')+'></label><small>'+(m.photo?'Без нового файла сохранится текущее фото.':live?'Выберите портрет с хорошо видимым лицом.':'Можно оставить пустым для примера.')+'</small><button class="primary">Далее</button></form>')}
async function photo(file,fallback){if(!file?.size)return fallback
 if(file.size>20000000)throw Error('Фото должно быть меньше 20 МБ')
 let img=await createImageBitmap(file),c=document.createElement('canvas'),s=Math.min(1,900/Math.max(img.width,img.height));c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();return c.toDataURL('image/jpeg',.78)}
async function step(e){e.preventDefault();try{let data=new FormData(e.target),{pic,...v}=Object.fromEntries(data);v.goals=data.getAll('goals');if(!v.goals.length)return toast('Выберите хотя бы один формат знакомства');Object.assign(draft,v,{age:+v.age,photo:await photo(pic,draft.photo||'/img/14.jpg')})
 modal('<h2>Подтвердите фото</h2><small>Шаг 2 из 2 · Ручная проверка</small><p>Напишите этот код на бумаге и сделайте селфи с листком рядом с лицом.</p><h1>'+draft.code+'</h1><form class="stack" onsubmit="submitProfile(event)"><label>Селфи с кодом<input name="pic" type="file" accept="image/*" capture="user" '+(live?'required':'')+'></label><small>Селфи доступно модератору и удаляется из заявки после решения. В каталоге его не видно. '+(live?'Для связи нужен публичный @username Telegram.':'В демо можно пропустить фото.')+'</small><label class="row"><input type="checkbox" required>Мне есть 18 лет. Согласен на проверку фото, публикацию анкеты среди участников и показ моего @username при взаимной симпатии.</label><button class="primary">Отправить на проверку</button></form>')}catch(err){toast(err.message)}}
async function submitProfile(e){e.preventDefault();try{draft.proof=await photo(e.target.pic.files[0],draft.photo);if(live){if(!await call('submit',{...draft,consent:true}))return}else{state.me={...draft,id:'me',status:'pending'};state.queue.unshift(state.me)}draft={};go(0)}catch(err){toast(err.message)}}
function review(){let p=state.queue[0];modal('<h2>Модерация · '+state.queue.length+'</h2>'+(p?'<p>'+esc(p.name)+', '+p.age+' · '+esc(p.city)+' · '+(p.sex==='w'?'Женщина':'Мужчина')+'</p>'+tags(p)+'<p>'+esc(p.bio)+'</p><div class="pair"><div>Анкета<img src="'+p.photo+'"></div><div>Селфи<img src="'+p.proof+'"></div></div><p>Сверьте лицо и код <b>'+esc(p.code)+'</b>. '+(!live?'Демо использует условные фото.':'')+'</p><div class="stack">'+btn('Одобрить и опубликовать','decide(true)','primary')+input('Причина отказа','reason','','maxlength="250"')+btn('Отклонить','decide(false)','danger')+'</div>':'<p>Новых заявок нет.</p>'))}
async function decide(accept){let p=state.queue[0],reason=$('[name=reason]').value.trim();if(!accept&&!reason)return toast('Укажите причину')
 if(live){if(!await call('review',{id:p.id,revision:p.revision,accept,reason}))return}else{state.queue.shift();if(p.id==='me')Object.assign(state.me,{status:accept?'approved':'rejected',reason,proof:null});else if(accept)state.people.push({...p,liked:false})}render();review()}
async function call(action,data={}){if(busy)return false;busy=true;try{let r=await fetch(web?'/web/api':'/api',{method:'POST',headers:{'Content-Type':'application/json','Authorization':tg?.initData||''},body:JSON.stringify({action,...data})}),v=await r.json();if(web&&r.status===401){signIn();return false}if(!r.ok)throw Error(v.error);state=v;return true}catch(e){toast(e.message);return false}finally{busy=false}}
async function refresh(){if(live&&!await call('read')){if(!state.loaded&&!web)$('main').textContent='Откройте YouChoose через кнопку приложения в Telegram.';return}render()}
const examples=new Map()
let room=null,checking=false
function chatRows(){
 if(live)return state.chats||[]
 return candidates().filter(match).map(p=>{
  const last=examples.get(p.id)?.at(-1)
  return {id:p.id,preview:last?.body,sent:last?.sent,mine:last?.mine,unread:0}
 }).sort((a,b)=>(b.sent||0)-(a.sent||0))
}
function countBadge(){
 const n=chatRows().reduce((s,c)=>s+c.unread,0)
 return '<span id="unread">'+(n?'<b class="counter">'+n+'</b>':'')+'</span>'
}
function clock(ms){
 const date=new Date(ms)
 return date.toDateString()===new Date().toDateString()?date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):date.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})+' '+date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})
}
function showInbox(){
 const peopleById=new Map(candidates().filter(match).map(p=>[p.id,p]))
 const rows=chatRows().map(c=>{
  const p=peopleById.get(c.id)
  if(!p)return ''
  return '<button class="conversation" onclick="openChat(\''+p.id+'\')"><img class="avatar" alt="" src="'+p.photo+'"><span class="summary"><strong>'+esc(p.name)+' '+badge+'</strong><span>'+(c.preview?(c.mine?'Вы · ':'')+esc(c.preview):'Взаимная симпатия · Напишите первым')+'</span></span><span class="stamp">'+(c.sent?clock(c.sent):'')+(c.unread?'<b class="counter">'+c.unread+'</b>':'')+'</span></button>'
 }).join('')
 $('main').innerHTML='<section class="inbox"><h1>Чаты</h1>'+(rows||'<div class="empty">После взаимной симпатии здесь появится ваш чат.<p>'+btn('К знакомствам','go(0)','soft')+'</p></div>')+'</section>'
}
async function chatRequest(action,data={}){
 const res=await fetch(web?'/web/api':'/api',{method:'POST',headers:{'Content-Type':'application/json',Authorization:tg?.initData||''},body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(12000)})
 const result=await res.json()
 if(!res.ok)throw Object.assign(Error(result.error),{status:res.status})
 return result
}
async function syncInbox(){
 if(!live||!ok()||checking||busy||document.hidden)return
 checking=true
 try{
  const owner=state.me.id
  const {chats}=await chatRequest('inbox')
  if(owner!==state.me?.id||busy)return
  const ids=a=>a.map(c=>c.id).sort().join(',')
  if(ids(chats)!==ids(candidates().filter(match))){
   if(room&&!chats.some(c=>c.id===room.id))closeBox()
   await refresh()
   return
  }
  if(JSON.stringify(chats)===JSON.stringify(state.chats))return
  state.chats=chats
  if($('#unread'))$('#unread').outerHTML=countBadge()
  if(page===3)showInbox()
 }catch(e){if(e.status===401){closeBox();if(web)signIn();else location.reload()}else if(e.status===403){closeBox();await refresh()}}
 finally{checking=false}
}
function openChat(id){
 const p=candidates().find(x=>x.id===id&&match(x))
 if(!p)return
 modal('<div class="chatHead"><button onclick="detail(\''+id+'\')"><img class="avatar" src="'+p.photo+'" alt=""><span>'+esc(p.name)+', '+p.age+'</span>'+badge+'</button></div><div class="history" role="log" aria-label="Переписка"></div><form class="compose" onsubmit="sendText(event)"><textarea rows="1" name="message" maxlength="2000" aria-label="Сообщение" placeholder="Сообщение…" required></textarea><button class="primary" aria-label="Отправить" type="submit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V4m-7 7 7-7 7 7"/></svg></button></form>')
 d.classList.add('chat')
 room={id,items:[],older:false,read:0,pending:false,retry:null}
 const box=$('.compose textarea')
 box.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();box.form.requestSubmit()}}
 box.oninput=()=>{box.style.height='auto';box.style.height=box.scrollHeight+'px'}
 if(live){$('.compose button').disabled=true;$('.history').textContent='Загружаем переписку…';updateThread()}
 else {room.items=examples.get(id)||[];drawMessages(true)}
}
function drawMessages(bottom=false,prepend=false){
 const el=$('.history'),oldHeight=el.scrollHeight,oldTop=el.scrollTop
 const intro='<div class="hello">'+ic('heart')+'<strong>У вас взаимная симпатия!</strong><small>'+(live?'Начните разговор':'Демо · Первый ответ автоматический. При обновлении страницы переписка сбросится.')+'</small></div>'
 el.innerHTML=(room.older?btn('Ранее','updateThread(true)','earlier'):intro)+room.items.map(m=>'<div class="bubble '+(m.mine?'mine':'')+'">'+esc(m.body)+'<time>'+clock(m.sent)+(m.mine&&live?(m.id<=room.read?' · Прочитано':' · Отправлено'):'')+'</time></div>').join('')
 el.scrollTop=bottom?el.scrollHeight:prepend?oldTop+el.scrollHeight-oldHeight:oldTop
}
function chatFailure(e){
 if(e.status===401){closeBox();if(web)signIn();else location.reload();return}
 if(e.status===403){closeBox();go(3)}
 toast(e.message||'Не удалось обновить чат')
}
async function updateThread(older=false){
 const r=room
 if(!live||!r||r.pending||document.hidden)return
 r.pending=true
 try{
  const last=r.items.at(-1)?.id||0
  const result=await chatRequest('thread',{id:r.id,seen:$('.history').scrollHeight-$('.history').scrollTop-$('.history').clientHeight<70?last:0,...(older?{before:r.items[0]?.id}:{after:last})})
  if(room!==r)return
  if(!last&&!r.retry)$('.compose button').disabled=false
  const el=$('.history'),bottom=!last||el.scrollHeight-el.scrollTop-el.clientHeight<70
  if(!older&&last&&!result.messages.length&&r.read===(result.readThrough||0))return
  if(older||!last)r.older=result.more
  mergeMessages(r,result.messages)
  r.read=Math.max(r.read,result.readThrough||0)
  drawMessages(!older&&bottom,older)
 }catch(e){if(room===r)chatFailure(e)}
 finally{r.pending=false}
}
async function sendText(e){
 e.preventDefault()
 const r=room,box=e.target.elements.message,button=e.target.querySelector('button'),text=box.value.trim()
 if(!r||!text||button.disabled)return
 const nonce=r.retry?.text===text?r.retry.nonce:crypto.randomUUID()
 r.retry={text,nonce};button.disabled=true
 try{
  if(live){
   const result=await chatRequest('send',{id:r.id,text,nonce,after:r.items.at(-1)?.id||0})
   if(room!==r)return
   mergeMessages(r,result.messages)
   r.read=Math.max(r.read,result.readThrough||0)
  }else{
   r.items.push({mine:true,body:text,sent:Date.now()})
   if(r.items.length===1)r.items.push({mine:false,body:state.me.sex==='w'?'Привет! Рад знакомству 😊':'Привет! Рада знакомству 😊',sent:Date.now()})
   examples.set(r.id,r.items)
  }
  r.retry=null
  if(box.value.trim()===text){box.value='';box.style.height='auto'}
  drawMessages(true);if(page===3)showInbox();syncInbox()
 }catch(err){if(room===r)chatFailure(err)}
 finally{button.disabled=false}
}
function mergeMessages(r,items){
 r.items=[...new Map([...r.items,...items].map(m=>[m.id,m])).values()].sort((a,b)=>a.id-b.id)
}
if(live){
 setInterval(()=>updateThread(),2500)
 setInterval(syncInbox,6000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncInbox();updateThread()}})
}

if(!live&&new URLSearchParams(location.search).get('as')==='woman')state.me={...people[0],id:'me',status:'approved'}
if(!live&&new URLSearchParams(location.search).has('entry'))demoEntry();if(live){state={};tg?.ready();tg?.expand();setInterval(()=>{if(!d.open&&!document.hidden&&(state.me?.status==='pending'||(state.me?.status==='approved'&&!ok())))refresh()},20000)}refresh()

if(!live&&new URLSearchParams(location.search).has('chat')){
 const p=candidates().find(p=>p.incoming)
 if(p){p.liked=true;go(3);openChat(p.id)}
}
