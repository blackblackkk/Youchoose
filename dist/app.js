import {
  fresh,
  miniInitData,
  person,
  run,
  snapshot,
  formats,
  roles,
  day,
  order,
  settle,
  check,
} from './core.js'
const mode = document.documentElement.dataset.mode,
  demo = mode === 'demo',
  web = mode !== 'mini',
  tg = window.Telegram?.WebApp,
  $ = (q) => document.querySelector(q),
  D = $('dialog'),
  M = $('main'),
  H = $('header')
tg?.ready()
tg?.expand()
if (tg?.isVersionAtLeast?.('6.9')) tg.setHeaderColor('#080808')

const e = (x) =>
    String(x ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
  date = (t) => (t ? new Date(t).toLocaleDateString('ru-RU') : '—'),
  time = (t) =>
    new Date(t).toLocaleString('ru-RU', {
      dateStyle: 'short',
      timeStyle: 'short',
    }),
  money = (n) => Number(n).toLocaleString('ru-RU')
const icons = {
  feed: 'M4 3h6v10H3V4q0-1 1-1ZM14 3h6q1 0 1 1v4h-7ZM3 17h7v4H4q-1 0-1-1ZM14 12h7v8q0 1-1 1h-6Z',
  globe:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',
  check: 'M5 12l5 5 9-10',
  chevron: 'm7 10 5 5 5-5',
  shield: 'M12 2l8 3v6q0 7-8 11-8-4-8-11V5ZM8.5 12l2.5 2.5 5-5',
  sparkle: 'M12 2Q12 12 2 12Q12 12 12 22Q12 12 22 12Q12 12 12 2Z',
  camera:
    'M4 6h3l2-3h6l2 3h3a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2M16 13a4 4 0 11-8 0 4 4 0 118 0',
  plane: 'M21 3 2 11l8 3 3 7 8-18ZM10 14 21 3',
  save: 'M6 3h12v18l-6-4-6 4z',
  add: 'M12 4v16M4 12h16',
  chat: 'M21 11a9 9 0 0 1-13 8L3 21l1.5-5A9 9 0 1 1 21 11Z',
  me: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 8 0 0 1 16 0',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  filter:
    'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  x: 'M6 6l12 12M6 18 18 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
}
const ic = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  icons[k] +
  '"/></svg>'
const b = (label, action, id = '', cls = '') =>
    '<button type="button" class="' +
    cls +
    '" data-act="' +
    action +
    '" data-id="' +
    e(id) +
    '">' +
    label +
    '</button>',
  tag = (x, c = '') => '<span class="tag ' + c + '">' + e(x) + '</span>',
  empty = (x, k = 'sparkle') =>
    '<div class="empty"><i>' + ic(k) + '</i><p>' + x + '</p></div>',
  wrap = (x) => '<div class="wrap">' + x + '</div>',
  panel = (x) => '<section class="panel stack">' + x + '</section>',
  pair = (a, b) => '<div class="pair">' + a + b + '</div>'
const inp = (k, l, v = '', type = 'text', attrs = 'required') =>
    '<label>' +
    l +
    '<input name="' +
    k +
    '" type="' +
    type +
    '" value="' +
    e(v) +
    '" ' +
    attrs +
    '></label>',
  area = (k, l, v = '', n = 1000) =>
    '<label>' +
    l +
    '<textarea name="' +
    k +
    '" required maxlength="' +
    n +
    '">' +
    e(v) +
    '</textarea></label>',
  sel = (k, l, opts, v) =>
    '<label>' +
    l +
    '<select name="' +
    k +
    '">' +
    Object.entries(opts)
      .map(
        ([a, t]) =>
          '<option value="' +
          e(a) +
          '" ' +
          (a === v ? 'selected' : '') +
          '>' +
          e(t) +
          '</option>',
      )
      .join('') +
    '</select></label>',
  tick = (k, l, v = false, value = '1', req = '') =>
    '<label class="choice"><input type="checkbox" name="' +
    k +
    '" value="' +
    e(value) +
    '" ' +
    (v ? 'checked' : '') +
    ' ' +
    req +
    '>' +
    l +
    '</label>',
  form = (op, body, label, id = '') =>
    '<form class="stack" data-op="' +
    op +
    '" data-id="' +
    e(id) +
    '">' +
    body +
    '<button class="dark">' +
    label +
    '</button></form>'
const sexes = { w: 'Женщина', m: 'Мужчина' },
  plans = { base: 'Основной', premium: 'Premium' },
  statuses = {
    new: 'Новая',
    approved: 'Одобрено',
    pending: 'На проверке',
    rejected: 'Отклонено',
    archived: 'В архиве',
    removed: 'Снято',
    paid: 'Оплачено',
    closed: 'Закрыто',
    hold: 'Нужна сверка',
    refunded: 'Возврат',
  }
const currencies = Object.fromEntries(
  ['USD', 'EUR', 'RUB', 'AED', ...Intl.supportedValuesOf('currency')].map(
    (c) => [c, c],
  ),
)

// A single twisted bundle of fine heart contours, reused across entry and navigation.
const heart = `<svg class="heart" aria-hidden="true" viewBox="0 0 360 280" fill="none">
<defs><linearGradient id="silk" x1="0" x2="1" y1=".15" y2=".85">
<stop stop-color="#747474"/><stop offset=".19" stop-color="#f9f9f9"/><stop offset=".42" stop-color="#a0a0a0"/><stop offset=".58" stop-color="#e7e7e7"/><stop offset=".77" stop-color="#848484"/><stop offset="1" stop-color="#ffffff"/>
</linearGradient></defs>
<g stroke="url(#silk)" stroke-width=".92">${Array.from(
  { length: 42 },
  (_, i) => {
    const f = i / 41
    return `<path opacity="${0.58 + 0.35 * Math.cos(f * 6.28)}" transform="translate(180 140) rotate(${-23 + f * 62}) scale(${1 - f * 0.41} ${1 - f * 0.17})" d="M0 -52 C-42 -154 -186 -89 -108 17 C-77 60 -27 92 0 122 C30 90 84 54 110 12 C177 -98 42 -151 0 -52Z"/>`
  },
).join('')}</g>
<path fill="#dedede" d="M297 35q0 13 10 13-10 0-10 13 0-13-10-13 10 0 10-13M47 178q0 9 7 9-7 0-7 9 0-9-7-9 7 0 7-9M267 215q0 6 5 6-5 0-5 6 0-6-5-6 5 0 5-6"/>
</svg>`
const logo = '<img class="logo" src="/youchoose.jpg" alt="YouChoose">'
function welcome(message, action, extra = '') {
  return `<div class="welcome"><div class="intro">${heart}
    <h1>YouChoose</h1><p>${message}</p></div>
    <div class="actions">${action}${extra}</div></div>`
}
function avatar(p) {
  const seed = Array.from(p?.name || '').reduce(
    (n, c) => n + c.charCodeAt(0),
    0,
  )
  const [bg, ink] = [
    ['#e2e2e2', '#3e3e3e'],
    ['#d1d1d1', '#434343'],
    ['#e8e8e8', '#505050'],
    ['#bdbdbd', '#343434'],
    ['#f0f0f0', '#5e5e5e'],
  ][seed % 5]
  const female = p?.sex === 'w'
  const hair = female
    ? [
        'M23 27C4 22 12 0 28 9L35 17Z',
        'M22 28Q5 40 11 67L36 58Z',
        'M28 17Q6 21 16 53T3 73L39 66Z',
      ][seed % 3]
    : 'M22 39Q14 19 29 13Q39 8 50 11L60 9Q62 20 54 24Z'
  return `<svg class="avatar" viewBox="0 0 80 80" aria-label="Аватар" style="background:${bg}"><g fill="${ink}" transform="${seed % 2 ? 'translate(80 0) scale(-1 1)' : ''}">
 <path d="${hair}"/><path d="M4 81C6 66 23 64 29 54L30 45C9 25 29 4 47 13Q57 17 56 31L60 38L56 40L55 43L53 44L55 45L53 51Q52 53 44 51L44 58Q48 62 59 66Q71 70 76 81Z"/>
 <path stroke="${bg}" stroke-width="1.2" fill="none" d="M44 51Q38 49 35 44M50 32l4 1M21 62Q29 68 45 60"/>
 ${female ? '<circle cx="34" cy="39" r="2" fill="#f4f4f4"/><path fill="#f4f4f4" d="M34 41l1.5 6-1.5 2-1.5-2Z"/>' : ''}
 </g></svg>`
}
const params = new URLSearchParams(location.search)
let S,
  U,
  V,
  page =
    location.pathname === '/admin' || params.has('admin') ? 'admin' : 'feed',
  section = 'Обзор',
  filter = {},
  goal = '',
  thread = '',
  stream,
  clip,
  challenge,
  notice,
  lookup = '',
  period = 30,
  adminFilter = {},
  sending = false
function seed() {
  S = fresh()
  U = person(S, '100')
  Object.assign(U, {
    role: 'owner',
    name: 'Алексей',
    age: 31,
    sex: 'm',
    country: 'Россия',
    city: 'Москва',
    bio: 'Люблю путешествия и архитектуру.',
    status: 'approved',
    base: Date.now() + 30 * day,
    alerts: true,
    promo: true,
  })
  const cities = [
    ['Москва', 'Россия'],
    ['Дубай', 'ОАЭ'],
    ['Санкт-Петербург', 'Россия'],
    ['Париж', 'Франция'],
    ['Стамбул', 'Турция'],
    ['Милан', 'Италия'],
  ]
  const titles = [
    'Вечер в хорошей компании',
    'Знакомство для долгих отношений',
    'Выставка и ужин в Петербурге',
    'Встретимся в Париже',
    'Выходные у Босфора',
    'Ищу близкого по духу человека',
  ]
  const bios = [
    'Хочу познакомиться за ужином в центре. Ценю чувство юмора, лёгкость и уважение к личному времени.',
    'Живу между Дубаем и Москвой. Люблю море, путешествия и людей, с которыми можно говорить обо всём.',
    'Предлагаю сходить в галерею, а после прогуляться по набережной. Открыта к новым знакомствам.',
    'Буду в городе до конца месяца. Хочется вместе открывать маленькие рестораны и слушать джаз.',
    'Ищу компанию для прогулок по старому городу и завтраков с видом на воду.',
    'Интересуют регулярные встречи. Ценю искренность, тактичность и чувство стиля.',
  ]
  for (let i = 0; i < 12; i++) {
    const j = i % 6,
      p = person(S, String(200 + i)),
      [city, country] = cities[j]
    Object.assign(p, {
      name: 'Алиса София Ева Анна Майя Ника Максим Артём Михаил Илья Роман Даниил'.split(
        ' ',
      )[i],
      age: 24 + ((i * 3) % 14),
      sex: i < 6 ? 'w' : 'm',
      city,
      country,
      bio: 'Люблю искусство, новые города и интересных собеседников.',
      status: 'approved',
      base: Date.now() + 20 * day,
      premium: j === 1 || j === 4 ? Date.now() + day * 10 : 0,
      promo: true,
      last: Date.now() - j * 3600000,
    })
    run(S, p, {
      op: 'post',
      title: titles[j],
      body: bios[j].replace('Открыта', i < 6 ? 'Открыта' : 'Открыт'),
      city,
      country,
      amount: [30000, 3000, 25000, 1800, 500, 2000][j],
      currency: ['RUB', 'USD', 'RUB', 'EUR', 'USD', 'EUR'][j],
      goals: j === 2 ? formats : [formats[j % 2]],
    })
    Object.assign(S.ads.at(-1), {
      status: 'approved',
      bump: Date.now() - [4, 18, 42, 63, 180, 290][j] * 60000,
    })
  }
  const p = person(S, '555')
  Object.assign(p, {
    name: 'Вера',
    age: 26,
    sex: 'w',
    city: 'Казань',
    country: 'Россия',
    bio: 'Живу в Казани.',
    status: 'pending',
    revision: 'sample',
    task: 'Демонстрационная заявка',
  })
  S.ads.push({
    ...S.ads[0],
    id: crypto.randomUUID(),
    title: 'Прогулка в субботу',
    status: 'pending',
  })
  if (params.has('woman')) U = S.users[1]
}
function toast(text) {
  const o = $('output')
  ;(D.open ? D : document.body).append(o)
  o.textContent = text
  o.hidden = false
  clearTimeout(notice)
  notice = setTimeout(() => (o.hidden = true), 4000)
}
function stop() {
  stream?.getTracks().forEach((t) => t.stop())
  stream = null
}
function close() {
  stop()
  clip = null
  challenge = null
  thread = ''
  document.body.append($('output'))
  D.close()
  D.innerHTML = ''
}
D.oncancel = (ev) => {
  ev.preventDefault()
  close()
}
function modal(title, body) {
  close()
  D.innerHTML =
    b(ic('x') + '<span class="sr">Закрыть</span>', 'close', '', 'round close') +
    '<div class="stack"><h2>' +
    title +
    '</h2>' +
    body +
    '</div>'
  D.setAttribute('aria-labelledby', 'dialog-heading')
  D.querySelector('h2').id = 'dialog-heading'
  D.showModal()
  D.scrollTop = 0
}
async function request(x) {
  if (demo) {
    if (x.op === 'challenge')
      return { task: 'Поверните голову вправо и моргните', token: 'demo' }
    if (x.op === 'invoice') settle(S, order(S, U, x))
    else run(S, U, x, web)
    if (x.op === 'delete') {
      location.reload()
      return
    }
    return snapshot(S, U, web)
  }
  const r = await fetch(web ? '/web/api' : '/api', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: web ? '' : miniInitData(tg?.initData, location.hash),
    },
    body: JSON.stringify(x),
  })
  const v = await r.json()
  if (r.status === 401) {
    close()
    H.innerHTML = ''
    document.body.className = 'entry'
    H.innerHTML =
      '<div><div class="brand">' +
      logo +
      '</div><span class="age">18+</span></div>'
    M.innerHTML = welcome(
      'Размещайте объявления и знакомьтесь по всему миру.',
      web
        ? '<a href="/login">' + ic('plane') + ' Войти через Telegram</a>'
        : '<p>' +
            e(v.error || 'Откройте приложение через /start в боте.') +
            '</p>',
      '<small>' + ic('shield') + ' Анкеты проходят ручную проверку</small>',
    )
    V = null
    throw Object.assign(new Error('Требуется вход'), { shown: true })
  }
  if (r.status === 403) {
    close()
    V = null
    H.innerHTML = ''
    M.textContent = v.error
  }
  if (!r.ok) throw Error(v.error)
  return v
}
let seq = 0
async function sync(x = { op: 'read' }) {
  const n = ++seq,
    v = await request(x)
  if (v.deleted || x.op === 'logout') {
    location.replace(web ? '/' : '/mini')
    return
  }
  if (n === seq) {
    V = v
    render()
  }
}
const unread = (t) =>
  t.messages.filter((m) => m.from !== V.me.id && !m.seen).length
const mine = () => V.ads.filter((a) => a.owner === V.me.id),
  ad = (id) =>
    V.ads.find((a) => a.id === id) || V.admin.ads?.find((a) => a.id === id)
const locationText = (p) => e(p.city) + ', ' + e(p.country)
function author(p) {
  return (
    '<div class="person">' +
    '<span class="portrait ' +
    (p.online ? 'online' : '') +
    '">' +
    avatar(p) +
    '</span>' +
    '<div><strong>' +
    e(p.name) +
    ', ' +
    p.age +
    ((p.status && p.status !== 'approved') || p.task
      ? ''
      : ' <span class="verified" aria-label="Анкета подтверждена">' +
        ic('check') +
        '</span>') +
    '</strong> ' +
    (p.premium === true
      ? '<span class="premium">' + ic('sparkle') + ' Premium</span>'
      : '') +
    '<small>' +
    ic('pin') +
    ' ' +
    locationText(p) +
    '</small></div></div>'
  )
}
const price = (a) =>
  '<div class="price">' +
  money(a.amount) +
  ' <small>' +
  e(a.currency) +
  '</small></div>'
const ago = (t) => {
  let m = Math.max(0, Math.floor((Date.now() - t) / 60000))
  return m < 1
    ? 'Сейчас'
    : m < 60
      ? m + ' мин назад'
      : m < 1440
        ? Math.floor(m / 60) + ' ч назад'
        : date(t)
}
const save = (a) =>
  b(
    ic('save') +
      '<span class="sr">' +
      (V.me.saved.includes(a.id) ? 'Убрать из избранного' : 'В избранное') +
      '</span>',
    'save',
    a.id,
    'round ' + (V.me.saved.includes(a.id) ? 'saved' : ''),
  )
const existing = (a) =>
  V.threads.find((t) => t.ad === a.id && t.from === V.me.id)
const respond = (a) =>
  existing(a)
    ? b('Открыть чат', 'chat', existing(a).id, 'dark')
    : b('Откликнуться ' + ic('arrow'), 'reply', a.id, 'dark')
function card(a) {
  return (
    '<article class="card"><div class="bar">' +
    b(author(a.author), 'person', a.id, 'plain') +
    save(a) +
    '</div>' +
    '<div class="formats">' +
    a.goals
      .map((g) => tag(g, g === formats[0] ? 'single' : 'regular'))
      .join('') +
    '</div>' +
    '<div>' +
    b('<h3>' + e(a.title) + '</h3>', 'ad', a.id, 'plain') +
    '<p>' +
    e(a.body) +
    '</p></div><small class="stamp">' +
    ic('clock') +
    ' ' +
    ago(a.bump) +
    (a.city !== a.author.city ? ' · ' + locationText(a) : '') +
    '</small><div class="bar foot">' +
    price(a) +
    respond(a) +
    '</div></article>'
  )
}
function feed() {
  let list = V.ads.filter(
    (a) =>
      a.owner !== V.me.id &&
      (page !== 'saved' || V.me.saved.includes(a.id)) &&
      (!goal || a.goals.includes(goal)) &&
      ['country', 'city'].every(
        (k) =>
          !filter[k] || a[k].toLowerCase().includes(filter[k].toLowerCase()),
      ) &&
      (!filter.currency || a.currency === filter.currency) &&
      a.amount >= (+filter.low || 0) &&
      a.amount <= (+filter.high || Infinity) &&
      a.author.age >= (+filter.min || 18) &&
      a.author.age <= (+filter.max || 110) &&
      (!filter.online || a.author.online) &&
      (!filter.days || a.bump > Date.now() - filter.days * day),
  )
  return (
    '<div class="mast"><div><div class="eyebrow">' +
    ic(page === 'saved' ? 'save' : 'globe') +
    (page === 'saved'
      ? 'Ваша коллекция'
      : e(
          [filter.city, filter.country].filter(Boolean).join(', ') ||
            'Весь мир',
        )) +
    '</div><h1>' +
    (page === 'saved' ? 'Избранное' : 'Объявления') +
    '</h1></div>' +
    heart +
    '</div><div class="tools"><div class="tabs">' +
    ['', ...formats]
      .map((g) => b(g || 'Все', 'goal', g, g === goal ? 'selected' : ''))
      .join('') +
    '</div>' +
    b(
      ic('filter') +
        '<span>Фильтры</span>' +
        (Object.values(filter).some(Boolean) ? ' •' : ''),
      'filters',
      '',
      'outline filter',
    ) +
    '</div><div class="grid">' +
    (list.map(card).join('') ||
      (goal || Object.values(filter).some(Boolean)
        ? empty('По этим фильтрам ничего не нашлось', 'filter') +
          b('Сбросить фильтры', 'reset')
        : page === 'saved'
          ? empty(
              'Нажмите на закладку в объявлении, чтобы сохранить его здесь.',
              'save',
            )
          : empty('Здесь пока нет объявлений. Создайте первое.', 'feed') +
            b('Создать объявление', 'post', '', 'dark'))) +
    '</div>'
  )
}
function render() {
  if (!V) return
  const u = V.me,
    n = V.threads.reduce((a, t) => a + unread(t), 0)
  const entry =
    !V.access &&
    (page !== 'admin' || u.role === 'user') &&
    !u.name &&
    u.status === 'new'
  document.body.className = entry
    ? 'entry'
    : V.access && ['feed', 'saved'].includes(page)
      ? 'listing'
      : ''
  H.innerHTML =
    '<div>' +
    b(logo, 'go', 'feed', 'brand') +
    (V.access
      ? '<nav>' +
        [
          ['feed', 'Лента'],
          ['save', 'Избранное'],
          ['add', 'Создать'],
          ['chat', 'Чаты' + (n ? ' · ' + n : '')],
          ['me', 'Профиль'],
        ]
          .map(([k, l], i) => {
            const dest = ['feed', 'saved', 'post', 'chats', 'me'][i]
            return b(
              ic(k) + '<span>' + l + '</span>',
              i === 2 ? 'post' : 'go',
              dest,
              i === 2 ? 'plus' : page === dest ? 'on' : '',
            )
          })
          .join('') +
        '</nav>'
      : '') +
    (entry && !demo
      ? '<span class="age">18+</span>'
      : b(
          (entry ? '<span class="age">18+</span>' : avatar(u)) +
            '<span>' +
            (entry ? '' : demo ? 'Демо' : e(u.name || 'Профиль')) +
            '</span>' +
            ic('chevron'),
          'menu',
          '',
          'account',
        )) +
    '</div>'
  if (entry) {
    M.innerHTML = welcome(
      u.draft
        ? 'Анкета сохранена. Осталось записать короткое видео для модератора.'
        : 'Размещайте объявления и знакомьтесь по всему миру.',
      u.draft
        ? b('Продолжить верификацию' + ic('arrow'), 'verification') +
            b('Изменить анкету', 'profile', '', 'link')
        : b('Создать анкету' + ic('arrow'), 'profile'),
      '<small>' +
        ic('shield') +
        ' ' +
        (u.draft
          ? 'Видео увидит только модератор'
          : 'Видеопроверка после заполнения анкеты') +
        '</small>' +
        (u.role !== 'user'
          ? b('Панель управления', 'go', 'admin', 'link')
          : '') +
        b('Настройки', 'settingsMenu', '', 'link'),
    )
  } else if (page === 'admin' && u.role !== 'user') {
    const scroll = $('.admin')?.scrollLeft || 0
    M.innerHTML = admin()
    const tabs = $('.admin')
    tabs.scrollLeft = scroll
    const active = tabs.querySelector('.selected')
    if (active) {
      const dx =
        active.getBoundingClientRect().left - tabs.getBoundingClientRect().left
      if (dx < 0 || dx + active.offsetWidth > tabs.clientWidth)
        tabs.scrollLeft += dx + (active.offsetWidth - tabs.clientWidth) / 2
    }
  } else if (page === 'me' || !V.access) M.innerHTML = profile()
  else if (page === 'chats')
    M.innerHTML =
      '<div class="narrow stack"><h1>Чаты</h1>' +
      (V.threads
        .map((t) =>
          b(
            '<span class="bar">' +
              author(t.peer) +
              (unread(t)
                ? tag(unread(t), 'gold')
                : '<time>' + ago(t.messages.at(-1).at) + '</time>') +
              '</span><strong class="truncate">' +
              e(t.title) +
              '</strong><span class="truncate">' +
              e(t.messages.at(-1).text) +
              '</span>',
            'chat',
            t.id,
            'conversation panel',
          ),
        )
        .join('') ||
        empty('Откликнитесь на объявление, чтобы начать диалог.', 'chat') +
          b('К объявлениям', 'go', 'feed', 'dark')) +
      '</div>'
  else M.innerHTML = feed()
}
function profile() {
  const u = V.me,
    L = V.limits
  return (
    '<div class="narrow stack"><h1>Мой профиль</h1>' +
    panel(
      (u.name
        ? author(u) + '<p>' + e(u.bio) + '</p>'
        : '<h2>Добро пожаловать в YouChoose</h2>') +
        '<div class="state">' +
        ic(u.draft ? 'camera' : u.status === 'pending' ? 'clock' : 'shield') +
        '<span>' +
        e(
          u.draft
            ? 'Анкета сохранена. Для отправки модератору пройдите видеопроверку.'
            : {
                new: 'Для входа заполните анкету и запишите пятисекундный видеокружок. Только для совершеннолетних.',
                pending:
                  'Анкета на проверке. Оплата подписки доступна только после одобрения модератором.',
                rejected: u.reason,
                approved: V.access
                  ? 'Анкета подтверждена'
                  : 'Анкета подтверждена. Теперь можно активировать подписку.',
              }[u.status],
        ) +
        '</span></div>' +
        (u.draft
          ? b('Продолжить верификацию', 'verification', '', 'dark')
          : '') +
        (u.status !== 'pending'
          ? b(
              u.name || u.draft ? 'Изменить анкету' : 'Создать анкету',
              'profile',
              '',
              u.draft ? '' : 'dark',
            )
          : b('Обновить статус', 'refresh')) +
        (u.status === 'approved'
          ? '<div class="membership"><div>Основной доступ<strong>' +
            (u.sex === 'w' ? 'Бесплатно' : date(u.base)) +
            '</strong></div><div>' +
            ic('sparkle') +
            ' Premium<strong>' +
            (u.premium ? date(u.premium) : 'Не подключён') +
            '</strong></div></div>' +
            (web ? b('Тарифы и оплата', 'billing', '', 'gold') : '')
          : '') +
        (u.role !== 'user' ? b('Панель управления', 'go', 'admin') : ''),
    ) +
    (V.access
      ? panel(
          '<h2>Мои объявления</h2><div class="quotas">' +
            [
              ['Отклики за сутки', V.used + ' / ' + (L[0] || '∞')],
              ['Активные объявления', 'До ' + L[1]],
              ['Публикации за 30 дней', 'До ' + L[2]],
            ]
              .map(
                ([label, n]) =>
                  '<div class="bar"><span>' +
                  label +
                  '</span><strong>' +
                  n +
                  '</strong></div>',
              )
              .join('') +
            '</div>' +
            b(ic('add') + 'Создать объявление', 'post', '', 'dark') +
            mine()
              .map(
                (a) =>
                  '<div class="stack line"><h3>' +
                  e(a.title) +
                  '</h3><small>' +
                  statuses[a.status] +
                  (a.hidden ? ' · Скрыто' : '') +
                  ' · До ' +
                  date(a.until) +
                  ' · Просмотры ' +
                  a.views +
                  ' · Отклики ' +
                  a.replies +
                  '</small>' +
                  e(a.reason) +
                  wrap(
                    b('Изменить', 'post', a.id) +
                      b(a.hidden ? 'Показать' : 'Скрыть', 'hide', a.id) +
                      b('Поднять', 'bump', a.id) +
                      b('В архив', 'archive', a.id),
                  ) +
                  '</div>',
              )
              .join(''),
        )
      : '') +
    panel('<h3>Настройки</h3>' + settings(u)) +
    '</div>'
  )
}
function settings(u) {
  return (
    V.blocked
      .map((p) => b('Разблокировать · ' + e(p.name), 'unblock', p.id))
      .join('') +
    (web && !demo ? b('Выйти', 'logout') : '') +
    (u.role === 'user' ? b('Удалить аккаунт', 'delete', '', 'danger') : '') +
    '<small>Команды бота</small><div class="quotas"><div class="bar">Уведомления <strong>/on</strong></div><div class="bar">Рассылки <strong>/news</strong></div><div class="bar">Отключить всё <strong>/off</strong></div></div>'
  )
}
const geo = (p = {}, optional = false) =>
  pair(
    inp('country', 'Страна', p.country, 'text', optional ? '' : 'required'),
    inp('city', 'Город', p.city, 'text', optional ? '' : 'required'),
  )
function post(a = {}) {
  modal(
    a.id ? 'Изменить объявление' : 'Новое объявление',
    form(
      'post',
      inp(
        'title',
        'Заголовок',
        a.title,
        'text',
        'required maxlength="90" placeholder="Например, вечер в Петербурге"',
      ) +
        area('body', 'Описание', a.body, 1200) +
        geo(a.id ? a : V.me) +
        '<fieldset><legend>Формат знакомства <small>Можно оба</small></legend>' +
        formats.map((g) => tick('goals', g, a.goals?.includes(g), g)).join('') +
        '</fieldset>' +
        pair(
          inp('amount', 'Бюджет', a.amount, 'number', 'required min="1"'),
          sel('currency', 'Валюта', currencies, a.currency || 'USD'),
        ) +
        '<small>Публикация на ' +
        V.limits[3] +
        ' дней после ручной проверки. Изменения тоже проходят проверку.</small>',
      'Отправить на проверку',
      a.id,
    ),
  )
}
function billing() {
  const z = V.billing,
    u = V.me
  check(
    u.status === 'approved',
    'Оплата доступна после одобрения анкеты модератором',
  )
  modal(
    'Подписки',
    '<p>30 дней без автосписания. Premium оплачивается отдельно. Для мужчин требуется действующий основной доступ.</p>' +
      Object.keys(plans)
        .filter((k) => (k === 'base' ? u.sex === 'm' : V.access))
        .map((k) =>
          panel(
            '<h3>' +
              plans[k] +
              ' · ' +
              money((z[k] * (100 - z.discount)) / 100) +
              ' USDT</h3>' +
              (k === 'premium'
                ? '<small>До ' +
                  z.plus[1] +
                  ' объявлений · Отклики ' +
                  (z.plus[0] || 'без суточного лимита') +
                  ' · Действует защита от спама</small>'
                : '') +
              form(
                'quote',
                inp('code', 'Промокод', '', 'text', ''),
                'Рассчитать стоимость',
                k,
              ),
          ),
        )
        .join('') +
      z.orders
        .map(
          (o) =>
            '<small>' +
            date(o.created) +
            ' · ' +
            plans[o.plan] +
            ' · ' +
            o.amount +
            ' USDT · ' +
            statuses[o.status] +
            '</small>' +
            (o.url && o.status === 'pending'
              ? '<a href="' + e(o.url) + '">Перейти к оплате</a>'
              : ''),
        )
        .join('') +
      b('Проверить оплату', 'refreshBill'),
  )
}
async function record() {
  stop()
  clip = null
  const video = $('video'),
    button = $('[data-act=record]'),
    status = $('#camera')
  button.disabled = true
  $('#submitProfile').disabled = true
  const feedback = $('#profile-upload-status')
  feedback.textContent = ''
  try {
    const task = await request({ op: 'challenge' })
    if (!video.isConnected) return
    challenge = task
    const input = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 480 },
        height: { ideal: 480 },
      },
      audio: false,
    })
    if (!video.isConnected) {
      input.getTracks().forEach((t) => t.stop())
      return
    }
    stream = input
    video.parentElement.classList.add('live')
    video.srcObject = input
    video.controls = false
    await video.play()
    if (!video.isConnected) return
    const recorder = new MediaRecorder(input, { videoBitsPerSecond: 800000 }),
      chunks = []
    recorder.ondataavailable = (ev) => chunks.push(ev.data)
    status.textContent = challenge.task + ' · Приготовьтесь'
    await new Promise((r) => setTimeout(r, 2200))
    if (!video.isConnected) return
    recorder.start()
    let start = Date.now()
    video.parentElement.classList.add('recording')
    const counter = setInterval(
      () =>
        (status.textContent =
          challenge.task +
          ' · ' +
          Math.max(1, 5 - Math.floor((Date.now() - start) / 1000)) +
          ' с'),
      150,
    )
    await new Promise((r) => setTimeout(r, 5000))
    clearInterval(counter)
    video.parentElement.classList.remove('recording')
    if (!video.isConnected) return
    await new Promise((resolve) => {
      recorder.onstop = resolve
      recorder.stop()
    })
    if (!video.isConnected) return
    stop()
    video.srcObject = null
    const recording = new Blob(chunks)
    check(
      recording.size >= 12,
      'Камера не сохранила видео. Попробуйте записать ещё раз.',
    )
    const prefix = new DataView(await recording.slice(0, 8).arrayBuffer())
    const type = prefix.getUint32(0) === 0x1a45dfa3 ? 'video/webm' : 'video/mp4'
    const reader = new FileReader()
    await new Promise((resolve, reject) => {
      reader.onload = resolve
      reader.onerror = reject
      reader.readAsDataURL(recording.slice(0, recording.size, type))
    })
    if (!video.isConnected) return
    clip = reader.result
    video.src = clip
    video.controls = true
    video.pause()
    status.textContent =
      'Кружок записан, но ещё не отправлен. Подтвердите согласие и нажмите «Отправить».'
    button.textContent = 'Перезаписать'
    $('#submitProfile').disabled = false
  } catch (err) {
    if (!video.isConnected) return
    stop()
    video.parentElement.classList.remove('live', 'recording')
    video.removeAttribute('src')
    video.load()
    status.textContent =
      err.message === 'Камера не сохранила видео. Попробуйте записать ещё раз.'
        ? err.message
        : 'Не удалось записать видео. Проверьте доступ к камере и запишите кружок заново.'
  } finally {
    button.disabled = false
  }
}
function edit() {
  const u = V.me.draft || V.me
  modal(
    'Ваша анкета',
    form(
      'saveDraft',
      '<div class="steps">Шаг 1 из 2 · Расскажите о себе</div>' +
        inp(
          'name',
          'Имя или псевдоним',
          u.name,
          'text',
          'required maxlength="40" placeholder="Как к вам обращаться?"',
        ) +
        pair(
          inp('age', 'Возраст', u.age, 'number', 'required min="18" max="110"'),
          sel(
            'sex',
            'Пол',
            V.me.sex ? { [V.me.sex]: sexes[V.me.sex] } : sexes,
            u.sex,
          ),
        ) +
        geo(u) +
        area('bio', 'О себе', u.bio, 500) +
        tick(
          'adult',
          'Мне исполнилось 18 лет. Согласен на сохранение анкеты.',
          false,
          '1',
          'required',
        ) +
        '<small>Анкета сохранится как черновик. На следующем шаге понадобится камера.</small>',
      'Сохранить и продолжить',
    ),
  )
}
function verification() {
  const u = V.me.draft
  if (!u) return edit()
  modal(
    'Видеопроверка',
    form(
      'profile',
      '<div class="steps done">Шаг 2 из 2 · Анкета сохранена</div>' +
        '<div class="bar"><strong>' +
        e(u.name) +
        ', ' +
        u.age +
        '</strong>' +
        b('Изменить', 'profile') +
        '</div>' +
        '<p>Запишите 5 секунд без звука. Повторите действие из подсказки над камерой.</p>' +
        '<strong id="camera" aria-live="polite">Смотрите в камеру при хорошем освещении</strong><div class="lens">' +
        ic('camera') +
        '<video playsinline muted></video></div>' +
        b('Записать видеокружок', 'record') +
        (demo ? b('Использовать тестовую запись', 'mockVideo') : '') +
        '<small>Видео увидит только модератор. После проверки запись удалится из рабочей базы. Лента откроется после одобрения анкеты.</small>' +
        tick(
          'consent',
          'Согласен на проверку видео и показ анкеты через объявления.',
          false,
          '1',
          'required',
        ) +
        '<button id="submitProfile" class="dark" disabled>Отправить на проверку</button>' +
        '<p id="profile-upload-status" role="status" aria-live="polite"></p>',
      '',
      '',
    ).replace('<button class="dark"></button>', ''),
  )
}
function bubbles(t) {
  return t.messages
    .map(
      (m) =>
        '<div class="bubble ' +
        (m.from === V.me.id ? 'mine' : '') +
        '">' +
        e(m.text) +
        '<small>' +
        time(m.at) +
        (m.seen ? ' · Прочитано' : '') +
        '</small></div>',
    )
    .join('')
}
function drawChat(t) {
  modal(
    avatar(t.peer) + e(t.peer.name),
    '<small>' +
      e(t.title) +
      '</small><div class="history">' +
      bubbles(t) +
      '</div><div id="composer"></div>' +
      wrap(
        b('Пожаловаться', 'reportChat', t.id) +
          b('Заблокировать', 'blockChat', t.id, 'danger'),
      ),
  )
  thread = t.id
  updateChat(t, true)
}
function updateChat(t, bottom = false) {
  if (!t) {
    close()
    return
  }
  const el = $('.history'),
    was = el.scrollHeight - el.scrollTop - el.clientHeight < 60
  el.innerHTML = bubbles(t)
  if (bottom || was) el.scrollTop = el.scrollHeight
  const can = t.to === V.me.id || t.messages.some((m) => m.from !== V.me.id)
  if (!can)
    $('#composer').innerHTML =
      '<small>Отклик отправлен. Дождитесь ответа автора.</small>' +
      (demo ? b('Имитировать ответ', 'mockAnswer', t.id) : '')
  else if (!$('#composer form'))
    $('#composer').innerHTML = form(
      'send',
      '<textarea aria-label="Сообщение" name="text" placeholder="Сообщение…" required maxlength="2000"></textarea>',
      ic('plane') + '<span class="sr">Отправить</span>',
      t.id,
    )
}
const sections = () =>
  [
    ['Обзор', 'manage'],
    ['Проверки', 'review'],
    ['Объявления', 'review'],
    ['Жалобы', 'review'],
    ['Участники', 'users'],
    ['Тарифы', 'manage'],
    ['Промокоды', 'marketing'],
    ['Рассылки', 'marketing'],
    ['Финансы', 'finance'],
    ['Журнал', 'manage'],
  ]
    .filter(([, k]) => V.rights[k])
    .map(([t]) => t)
const stat = (items) =>
  '<div class="stats">' +
  items
    .map(
      ([l, n]) =>
        '<div class="panel"><small>' +
        l +
        '</small><strong>' +
        n +
        '</strong></div>',
    )
    .join('') +
  '</div>'
const limitFields = (key, L) =>
  [
    'Отклики за сутки (0 = без лимита)',
    'Активные объявления',
    'Публикации за 30 дней',
    'Срок объявления, дней',
    'Поднятие через, ч',
  ]
    .map((l, i) => inp(key + i, l, L[i], 'number', 'required min="0"'))
    .join('')
const revenue = (os) =>
  money(os.filter((o) => o.status === 'paid').reduce((n, o) => n + o.amount, 0))
function admin() {
  const A = V.admin,
    tabs = sections()
  if (!tabs.includes(section)) section = tabs[0]
  let body = ''
  if (section === 'Обзор') {
    const since = Date.now() - period * day,
      users = A.users.filter(
        (p) =>
          (!adminFilter.sex || adminFilter.sex === p.sex) &&
          ['city', 'country'].every(
            (k) =>
              !adminFilter[k] ||
              p[k]?.toLowerCase() === adminFilter[k].toLowerCase(),
          ),
      ),
      orders = A.orders.filter(
        (o) => o.paid >= since && users.some((p) => p.uid === o.uid),
      )
    const days = Array.from(
      { length: period },
      (_, i) =>
        users.filter(
          (p) =>
            p.created >= since + i * day && p.created < since + (i + 1) * day,
        ).length,
    )
    body =
      wrap(
        [1, 7, 30]
          .map((n) =>
            b(n + ' дн.', 'period', n, n === period ? 'selected' : ''),
          )
          .join('') + b('Фильтры', 'analytics'),
      ) +
      stat([
        ['Участники', users.length],
        ['Мужчины', users.filter((p) => p.sex === 'm').length],
        ['Женщины', users.filter((p) => p.sex === 'w').length],
        [
          'Онлайн · 5 мин',
          users.filter((p) => p.last > Date.now() - 300000).length,
        ],
        ['Активные за период', users.filter((p) => p.last >= since).length],
        ['Новые', days.reduce((a, b) => a + b, 0)],
        [
          'Основная подписка',
          users.filter((p) => p.base > Date.now() && p.sex === 'm').length,
        ],
        ['Premium', users.filter((p) => p.premium > Date.now()).length],
        ['Доход · USDT', revenue(orders)],
        [
          'На проверке · все',
          A.profiles.length +
            A.ads.filter((a) => a.status === 'pending').length,
        ],
        ['Жалобы · все', A.reports.filter((r) => r.open).length],
        ['Объявления', users.reduce((n, p) => n + p.ads, 0)],
        ['Отклики · все', A.totals.replies],
        ['Опубликовано · все', A.totals.ads],
      ]) +
      panel(
        '<h3>Регистрации по дням</h3>' +
          days
            .map(
              (n, i) =>
                '<div class="bar"><small>' +
                date(since + i * day) +
                '</small><div class="meter" style="flex:1"><i style="width:' +
                (100 * n) / Math.max(1, ...days) +
                '%"></i></div>' +
                n +
                '</div>',
            )
            .join(''),
      )
  }
  if (section === 'Проверки')
    body =
      wrap(
        b('Обновить заявки', 'refresh') +
          tag('На проверке: ' + A.profiles.length),
      ) +
      (V.me.status === 'pending'
        ? panel(
            '<strong>Ваша анкета отправлена на проверку</strong><small>Своё видео нельзя проверить с этого аккаунта. Заявка видна другому модератору.</small>',
          )
        : V.me.draft
          ? panel(
              '<strong>Ваша анкета ещё не отправлена</strong><small>Отправьте кружок после записи. Своё видео проверяет другой модератор.</small>' +
                b('Продолжить верификацию', 'verification', '', 'dark'),
            )
          : '') +
      (A.profiles.length
        ? ''
        : empty(
            'Нет заявок с видео. Анкета появится здесь после отправки видеокружка. Свою заявку подтверждает другой модератор.',
          )) +
      A.profiles
        .map((p) =>
          panel(
            author(p) +
              '<p>' +
              e(p.bio) +
              '</p>' +
              b('Открыть видеокружок', 'verify', p.id, 'dark'),
          ),
        )
        .join('')
  if (section === 'Объявления')
    body = [...A.ads]
      .sort(
        (a, b) =>
          Number(b.status === 'pending') - Number(a.status === 'pending'),
      )
      .map((a) =>
        panel(
          author(a.author) +
            '<strong>' +
            e(a.title) +
            '</strong><p>' +
            e(a.body) +
            '</p>' +
            price(a) +
            locationText(a) +
            ' · ' +
            a.goals.map(e).join(', ') +
            ' · ' +
            statuses[a.status] +
            (a.status === 'pending'
              ? b('Рассмотреть', 'moderate', a.id)
              : b('Снять публикацию', 'removeAd', a.id)),
        ),
      )
      .join('')
  if (section === 'Жалобы')
    body = A.reports
      .map((r) =>
        panel(
          '<strong>' +
            e(A.ads.find((a) => a.id === r.ad)?.title || 'Объявление удалено') +
            '</strong><small>На участника ' +
            e(r.owner) +
            ' · ' +
            time(r.at) +
            '</small><p>' +
            e(r.reason) +
            '</p>' +
            (r.open ? b('Закрыть жалобу', 'resolve', r.id) : 'Закрыто'),
        ),
      )
      .join('')
  if (section === 'Участники')
    body =
      form(
        'lookup',
        inp('q', 'Имя, Telegram ID или @username', lookup, 'search', ''),
        'Найти',
      ) +
      A.users
        .filter((p) =>
          [p.id, p.name, p.uid, p.username]
            .join(' ')
            .toLowerCase()
            .includes(lookup.toLowerCase().replace(/^@/, '')),
        )
        .map((p) =>
          panel(
            '<div class="bar"><strong>' +
              e(p.name || p.uid) +
              '</strong>' +
              b('Открыть', 'user', p.id) +
              '</div><small>' +
              p.uid +
              ' · ' +
              roles[p.role] +
              ' · ' +
              (p.banned ? 'Заблокирован' : statuses[p.status]) +
              ' · ' +
              (p.last ? time(p.last) : 'Нет активности') +
              '</small>',
          ),
        )
        .join('')
  if (section === 'Тарифы') {
    const z = A.settings
    body = panel(
      form(
        'settings',
        pair(
          inp('base', 'Мужчины · 30 дней, $', z.base, 'number'),
          inp('premium', 'Premium отдельно, $', z.premium, 'number'),
        ) +
          inp('discount', 'Общая скидка, %', z.discount, 'number') +
          ['w', 'm', 'plus']
            .map(
              (k, i) =>
                '<h3>' +
                ['Женщины', 'Мужчины', 'Premium'][i] +
                '</h3>' +
                limitFields(k, z[k]),
            )
            .join(''),
        'Сохранить настройки',
      ),
    )
  }
  if (section === 'Промокоды')
    body =
      b('Создать промокод', 'coupon', '', 'dark') +
      A.codes
        .map((c) =>
          panel(
            '<strong>' +
              e(c.code) +
              '</strong><small>−' +
              c.percent +
              '% · −$' +
              c.fixed +
              ' · +' +
              c.days +
              ' дн. · ' +
              c.used +
              '/' +
              c.max +
              ' · До ' +
              date(c.until) +
              '</small>' +
              b(c.enabled ? 'Отключить' : 'Включить', 'toggleCode', c.code),
          ),
        )
        .join('')
  if (section === 'Рассылки')
    body =
      b('Создать рассылку', 'campaign', '', 'dark') +
      A.campaigns
        .map((c) =>
          panel(
            '<strong>' +
              (c.test ? 'Тест' : sexes[c.sex] || 'Все') +
              ' · ' +
              time(c.at) +
              '</strong><p>' +
              e(c.text) +
              '</p><small>Отправлено ' +
              c.sent +
              ' из ' +
              c.total +
              ' · Ошибок ' +
              c.failed +
              '</small>',
          ),
        )
        .join('')
  if (section === 'Финансы')
    body =
      stat([
        ['Всего USDT', revenue(A.orders)],
        ...Object.keys(plans).map((k) => [
          plans[k],
          revenue(A.orders.filter((o) => o.plan === k)),
        ]),
      ]) +
      b('Экспорт CSV для Excel', 'export') +
      A.orders
        .map((o) =>
          panel(
            '<strong>' +
              o.amount +
              ' USDT · ' +
              plans[o.plan] +
              '</strong><small>' +
              time(o.created) +
              ' · ' +
              o.uid +
              ' · ' +
              statuses[o.status] +
              ' · ' +
              e(o.code) +
              '</small>',
          ),
        )
        .join('')
  if (section === 'Журнал')
    body = A.audit
      .map((a) =>
        panel(
          time(a.at) +
            ' · ' +
            e(a.who) +
            ' · ' +
            e(a.action) +
            ' ' +
            e(a.target),
        ),
      )
      .join('')
  return (
    '<div class="stack"><div class="bar"><h1>Управление</h1>' +
    b('В приложение', 'go', 'feed') +
    (V.rights.review && section !== 'Проверки' && A.profiles.length
      ? b('Видеопроверки · ' + A.profiles.length, 'section', 'Проверки', 'dark')
      : '') +
    '</div><div class="wrap admin">' +
    tabs
      .map((k) => b(k, 'section', k, k === section ? 'selected' : 'outline'))
      .join('') +
    '</div>' +
    (body || empty('Здесь пока пусто')) +
    '</div>'
  )
}
function userPanel(p) {
  const R = V.rights,
    id = p.id
  modal(
    e(p.name || p.uid),
    '<small>Telegram ' +
      p.uid +
      ' · @' +
      e(p.username) +
      ' · ' +
      locationText(p) +
      '<br>Регистрация ' +
      date(p.created) +
      ' · Активность ' +
      (p.last ? time(p.last) : '—') +
      '<br>Основной до ' +
      date(p.base) +
      ' · Premium до ' +
      date(p.premium) +
      '<br>Объявления ' +
      p.ads +
      ' · Диалоги ' +
      p.chats +
      ' · Жалобы ' +
      p.reports +
      '</small>' +
      form(
        'note',
        inp('note', 'Внутренняя заметка', p.note, 'text', ''),
        'Сохранить',
        id,
      ) +
      form(
        'direct',
        area('text', 'Личное сообщение через бота'),
        'Отправить',
        id,
      ) +
      (R.manage
        ? form(
            'grant',
            pair(
              sel('plan', 'Тариф', plans),
              inp('days', 'Дней', 30, 'number'),
            ),
            'Продлить доступ',
            id,
          ) +
          form(
            'limits',
            limitFields(
              'l',
              p.limits || V.admin.settings[p.sex] || V.admin.settings.w,
            ),
            'Сохранить личные лимиты',
            id,
          ) +
          b('Вернуть общие лимиты', 'resetLimits', id) +
          wrap(
            b('Повторная проверка', 'recheck', id) +
              b(p.banned ? 'Разблокировать' : 'Заморозить', 'ban', id) +
              b('Удалить', 'erase', id, 'danger'),
          )
        : '') +
      (R.team && p.role !== 'owner'
        ? form(
            'role',
            sel(
              'role',
              'Роль',
              Object.fromEntries(
                Object.entries(roles).filter(([k]) => k !== 'owner'),
              ),
              p.role,
            ),
            'Назначить',
            id,
          )
        : '') +
      (V.admin.orders || [])
        .filter((o) => o.uid === p.uid)
        .map(
          (o) =>
            '<small>' +
            date(o.created) +
            ' · ' +
            o.amount +
            ' USDT · ' +
            statuses[o.status] +
            '</small>',
        )
        .join(''),
  )
}
const allSex = { '': 'Все', m: 'Мужчины', w: 'Женщины' }
function campaign() {
  modal(
    'Рассылка через бота',
    form(
      'campaign',
      '<small>Только подписавшиеся через /news. Для теста включите /on.</small>' +
        sel('sex', 'Получатели', allSex) +
        sel('segment', 'Группа', {
          '': 'Все',
          plus: 'Premium',
          free: 'Без подписки',
          ending: 'Истекает за 3 дня',
        }) +
        geo({}, true) +
        inp('inactive', 'Не заходили, дней', 0, 'number', 'min="0"') +
        area('text', 'Текст') +
        sel('type', 'Медиа', { photo: 'Фото', video: 'Видео', gif: 'GIF' }) +
        inp('media', 'HTTPS-ссылка на медиа', '', 'url', '') +
        inp('link', 'Ссылка кнопки', '', 'url', '') +
        inp('label', 'Текст кнопки', '', 'text', 'maxlength="40"') +
        inp('at', 'Отложить до · местное время', '', 'datetime-local', '') +
        b('Отправить тест себе', 'testCampaign'),
      'Предпросмотр',
    ),
  )
}
let pendingCampaign, quote
async function click(k, id) {
  const u = V.me,
    A = V.admin,
    a = ad(id)
  if (k === 'close') return close()
  if (k === 'go') {
    close()
    page = id
    await sync()
    scrollTo(0, 0)
    return
  }
  if (k === 'returnDemo' && demo) {
    U = person(S, '777')
    page = 'me'
    close()
    return sync()
  }
  if (k === 'ownerDemo' && demo) {
    U = S.users[0]
    page = 'admin'
    section = 'Проверки'
    close()
    return sync()
  }
  if (k === 'settingsMenu') return modal('Настройки', settings(u))
  if (k === 'menu')
    return modal(
      'YouChoose',
      b('Мой профиль', 'go', 'me') +
        (u.role !== 'user' ? b('Панель управления', 'go', 'admin') : '') +
        (demo
          ? '<small>Демо с вымышленными данными. Изменения сбрасываются при обновлении. Платежи и рассылки имитируются.</small><a href="/">Войти как мужчина</a><a href="/?woman">Войти как женщина</a><a href="/?admin">Панель владельца</a>' +
            b('Пройти регистрацию', 'register') +
            b('Проверить заявки в этом демо', 'ownerDemo') +
            (S.users.some((p) => p.uid === '777')
              ? b('Вернуться к тестовой анкете', 'returnDemo')
              : '')
          : ''),
    )
  if (k === 'register' && demo) {
    U = person(S, '777')
    page = 'me'
    close()
    return sync()
  }
  if (k === 'profile') return edit()
  if (k === 'verification') return verification()
  if (k === 'record') return record()
  if (k === 'mockVideo' && demo) {
    challenge = { task: 'Тестовая запись' }
    clip = 'demo'
    $('#submitProfile').disabled = false
    $('#camera').textContent = 'Тестовая запись готова'
    return
  }
  if (k === 'goal') {
    goal = id
    return render()
  }
  if (k === 'reset') {
    filter = {}
    goal = ''
    close()
    return render()
  }
  if (k === 'filters')
    return modal(
      'Фильтры',
      form(
        'filters',
        geo(filter, true) +
          pair(
            inp('min', 'Возраст от', filter.min, 'number', 'min="18"'),
            inp('max', 'До', filter.max, 'number', 'min="18"'),
          ) +
          sel(
            'currency',
            'Валюта',
            { '': 'Любая', ...currencies },
            filter.currency,
          ) +
          pair(
            inp('low', 'Бюджет от', filter.low, 'number', 'min="0"'),
            inp('high', 'До', filter.high, 'number', 'min="0"'),
          ) +
          sel(
            'days',
            'Опубликовано',
            {
              '': 'За всё время',
              1: 'За сутки',
              7: 'За неделю',
              30: 'За месяц',
            },
            filter.days || '',
          ) +
          tick('online', 'Только онлайн', filter.online),
        'Применить',
      ) + b('Сбросить', 'reset'),
    )
  if (k === 'post') return post(a)
  if (k === 'ad' || k === 'person') {
    await sync({ op: 'view', id })
    return modal(
      k === 'ad' ? e(a.title) : 'Профиль',
      author(a.author) +
        (k === 'ad'
          ? '<p>' +
            e(a.body) +
            '</p>' +
            (a.city !== a.author.city || a.country !== a.author.country
              ? '<small>' + ic('pin') + ' ' + locationText(a) + '</small>'
              : '') +
            '<div class="formats">' +
            a.goals
              .map((g) => tag(g, g === formats[0] ? 'single' : 'regular'))
              .join('') +
            '</div>' +
            price(a) +
            b('Профиль автора', 'person', id)
          : '<p>' +
            e(a.author.bio) +
            '</p><small>На платформе с ' +
            date(a.author.created) +
            '</small>') +
        respond(a) +
        wrap(
          b('Пожаловаться', 'report', id) +
            b('Заблокировать', 'block', id, 'danger'),
        ),
    )
  }
  if (k === 'reply')
    return modal(
      'Отклик на объявление',
      '<strong>' +
        e(a.title) +
        '</strong><small>Отклик откроет чат. Следующее сообщение можно отправить после ответа автора.</small>' +
        form(
          k,
          area('text', 'Первое сообщение', '', 2000),
          'Отправить отклик',
          id,
        ),
    )
  if (k === 'chat') {
    await sync({ op: 'seen', id })
    return drawChat(V.threads.find((t) => t.id === id))
  }
  if (k === 'mockAnswer' && demo) {
    const t = S.threads.find((t) => t.id === id)
    t.messages.push({
      from: t.to,
      text: 'Привет! Спасибо за отклик. Давай познакомимся.',
      at: Date.now(),
    })
    await sync()
    return updateChat(
      V.threads.find((t) => t.id === id),
      true,
    )
  }
  if (['report', 'reportChat'].includes(k))
    return modal(
      'Жалоба',
      form(
        k,
        area('reason', 'Что произошло?', '', 400),
        'Отправить модератору',
        id,
      ),
    )
  if (k === 'billing') return billing()
  if (k === 'refreshBill') {
    await sync()
    return billing()
  }
  if (k === 'pay') {
    await sync(quote)
    return billing()
  }
  if (k === 'section') {
    section = id
    return render()
  }
  if (k === 'period') {
    period = +id
    return render()
  }
  if (k === 'analytics')
    return modal(
      'Фильтр статистики',
      form(
        k,
        sel('sex', 'Пол', allSex, adminFilter.sex) + geo(adminFilter, true),
        'Применить',
      ),
    )
  if (k === 'user') return userPanel(A.users.find((p) => p.id === id))
  if (k === 'resetLimits') {
    await sync({ op: 'limits', id, limits: null })
    return close()
  }
  if (k === 'verify' || k === 'rejectVerification') {
    const p = A.profiles.find((item) => item.id === id)
    check(p, 'Заявка уже обработана. Обновите список.')
    const revision =
      '<input type="hidden" name="revision" value="' + e(p.revision) + '">'
    if (k === 'rejectVerification')
      return modal(
        'Отклонить верификацию',
        form(
          'verify',
          revision +
            '<input type="hidden" name="accept" value="no">' +
            sel('template', 'Причина', {
              '': 'Свой комментарий',
              'Видео нужно записать заново': 'Видео нужно записать заново',
              'Не видно лица': 'Не видно лица',
              'Задание не выполнено': 'Задание не выполнено',
            }) +
            inp('reason', 'Комментарий', '', 'text', 'maxlength="250"'),
          'Отклонить и отправить причину',
          id,
        ),
      )
    const v = demo ? { demo: true } : await request({ op: 'video', id })
    return modal(
      'Видеоверификация',
      '<p><strong>' +
        e(p.name) +
        '</strong> · Задание: ' +
        e(p.task) +
        '</p>' +
        (v.video
          ? '<video class="review-video" playsinline controls controlslist="nodownload" preload="metadata" aria-label="Видеокружок участника" src="' +
            e(v.video) +
            '"></video>'
          : v.demo
            ? '<small>Демо: реального видео нет.</small>'
            : '<small>Видео не сохранилось. Отклоните заявку с причиной «Видео нужно записать заново».</small>') +
        '<div class="review-actions stack">' +
        (v.video || v.demo
          ? form(
              'verify',
              revision + '<input type="hidden" name="accept" value="yes">',
              'Подтвердить верификацию',
              id,
            )
          : '') +
        b('Отклонить…', 'rejectVerification', id, 'outline') +
        '</div>',
    )
  }
  if (k === 'moderate') {
    const p = a
    return modal(
      'Решение модератора',
      form(
        k,
        '<input type="hidden" name="revision" value="' +
          p.revision +
          '">' +
          sel('accept', 'Решение', { no: 'Отклонить', yes: 'Одобрить' }) +
          sel('template', 'Шаблон отказа', {
            '': 'Свой вариант',
            'Не видно лица': 'Не видно лица',
            'Задание не выполнено': 'Задание не выполнено',
            'Исправьте описание': 'Исправьте описание',
          }) +
          inp(
            'reason',
            'Комментарий при отказе',
            '',
            'text',
            'maxlength="250"',
          ),
        'Подтвердить',
        id,
      ),
    )
  }
  if (k === 'coupon')
    return modal(
      'Промокод',
      form(
        k,
        inp('code', 'Код') +
          pair(
            inp('percent', 'Скидка, %', 0, 'number'),
            inp('fixed', 'Скидка, $', 0, 'number'),
          ) +
          pair(
            inp('days', 'Бонусные дни', 0, 'number'),
            inp('duration', 'Срок кода, дней', 30, 'number'),
          ) +
          inp('max', 'Активаций', 100, 'number') +
          sel('sex', 'Пол', allSex) +
          sel('plan', 'Тариф', { '': 'Любой', ...plans }) +
          inp('uid', 'Персональный Telegram ID', '', 'text', '') +
          tick('newOnly', 'Только первые 7 дней после регистрации'),
        'Создать',
      ),
    )
  if (k === 'campaign') return campaign()
  if (k === 'testCampaign') {
    const f = $('dialog form')
    if (f.reportValidity())
      await sync({
        ...Object.fromEntries(new FormData(f)),
        op: 'campaign',
        test: true,
        at: 0,
      })
    return toast(demo ? 'Тестовая имитация' : 'Проверьте историю отправок')
  }
  if (k === 'deliver') {
    check(pendingCampaign)
    const x = pendingCampaign
    pendingCampaign = null
    await sync(x)
    close()
    return toast(demo ? 'Демо без отправки' : 'Рассылка поставлена в очередь')
  }
  if (k === 'export') {
    const rows = [
      ['Дата', 'Telegram ID', 'Тариф', 'USDT', 'Статус', 'Код'],
      ...A.orders.map((o) => [
        time(o.created),
        o.uid,
        o.plan,
        o.amount,
        o.status,
        o.code,
      ]),
    ]
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob(
        [
          '\ufeff' +
            rows
              .map((row) =>
                row
                  .map(
                    (v) =>
                      '"' +
                      String(v)
                        .replace(/^[=+@\-\s]/, "' $&")
                        .replaceAll('"', '""') +
                      '"',
                  )
                  .join(';'),
              )
              .join('\r\n'),
        ],
        { type: 'text/csv' },
      ),
    )
    link.download = 'YouChoose.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 2000)
    return
  }
  if (
    [
      'delete',
      'erase',
      'ban',
      'recheck',
      'archive',
      'block',
      'blockChat',
      'removeAd',
    ].includes(k) &&
    !confirm(
      k === 'delete' || k === 'erase'
        ? 'Удалить профиль и переписку без возможности восстановления?'
        : 'Подтвердить действие?',
    )
  )
    return
  await sync({ op: k === 'refresh' ? 'read' : k, id })
  close()
}
function setUploadBusy(form, disabled) {
  for (const control of form.querySelectorAll(
    '#submitProfile, [data-act="record"], [data-act="profile"], input[name="consent"]',
  ))
    control.disabled = disabled
}
async function submit(f) {
  const data = new FormData(f),
    op = f.dataset.op,
    id = f.dataset.id,
    x = { ...Object.fromEntries(data), op, id }
  if (op === 'filters') {
    check(!x.max || +x.min <= +x.max)
    check(!x.high || +x.low <= +x.high)
    filter = x
    delete filter.op
    delete filter.id
    close()
    return render()
  }
  if (op === 'lookup' || op === 'analytics') {
    if (op === 'lookup') lookup = x.q
    else adminFilter = x
    close()
    return render()
  }
  if (op === 'quote') {
    quote = { op: 'invoice', plan: id, code: x.code }
    const z = V.billing,
      c = x.code.trim().toUpperCase()
    let amount = (z[id] * (100 - z.discount)) / 100,
      days = 30
    {
      const copy = demo ? structuredClone(S) : null
      const q = demo
        ? order(copy, person(copy, U.uid), quote)
        : await request({ ...quote, op: 'quote' })
      amount = q.amount
      days = q.days
      quote.expected = amount
      quote.days = days
    }
    return modal(
      'Подтверждение',
      plans[id] +
        ' · ' +
        days +
        ' дней · ' +
        money(amount) +
        ' USDT' +
        (demo ? '<small>Демонстрация без списания</small>' : '') +
        b(amount ? 'Получить счёт' : 'Активировать', 'pay', '', 'dark'),
    )
  }
  if (op === 'campaign') {
    x.at = x.at ? new Date(x.at).getTime() : Date.now()
    pendingCampaign = x
    const count = V.admin.audience.filter(
      (p) =>
        (!x.sex || x.sex === p.sex) &&
        ['city', 'country'].every(
          (k) => !x[k] || p[k]?.toLowerCase() === x[k].toLowerCase(),
        ) &&
        (!+x.inactive || p.last < Date.now() - x.inactive * day) &&
        (!x.segment ||
          {
            plus: p.premium > Date.now(),
            free: p.premium <= Date.now() && p.base < Date.now(),
            ending: [p.premium, p.base].some(
              (t) => t > Date.now() && t < Date.now() + 3 * day,
            ),
          }[x.segment]),
    ).length
    return modal(
      'Проверка рассылки',
      '<strong>' +
        allSex[x.sex] +
        ' · Получателей сейчас ' +
        count +
        '</strong><small>' +
        time(x.at) +
        '</small><p>' +
        e(x.text) +
        '</p>' +
        e(x.media) +
        ' ' +
        e(x.link) +
        b('Подтвердить рассылку', 'deliver', '', 'dark'),
    )
  }
  if (op === 'saveDraft') {
    await sync({ ...x, adult: !!x.adult })
    if (f.isConnected) verification()
    return
  }
  if (op === 'profile') {
    check(clip && challenge, 'Запишите видео')
    setUploadBusy(f, true)
    const status = f.querySelector('#profile-upload-status')
    status.textContent = 'Отправляем кружок. Не закрывайте приложение…'
    try {
      await sync({
        ...x,
        token: challenge.token,
        video: clip,
        consent: !!x.consent,
      })
    } catch (err) {
      // If the server saved the upload but the response was lost, don't ask for another recording.
      if (f.isConnected && !err.shown) {
        try {
          await sync()
        } catch {}
        if (!V || V.me.status !== 'pending') {
          status.textContent =
            'Кружок не отправлен. ' +
            (err instanceof TypeError
              ? 'Проверьте интернет и нажмите «Отправить» ещё раз.'
              : err.message)
          return
        }
      } else {
        return
      }
    } finally {
      if (f.isConnected) setUploadBusy(f, false)
    }
    page = 'me'
    close()
    render()
    toast('Кружок получен. Анкета на проверке.')
    return
  }
  if (op === 'post') x.goals = data.getAll('goals')
  if (op === 'settings' || op === 'limits')
    for (const k of op === 'settings' ? ['m', 'w', 'plus'] : ['l'])
      x[k === 'l' ? 'limits' : k] = Array.from({ length: 5 }, (_, i) =>
        data.get(k + i),
      )
  if (['verify', 'moderate'].includes(op)) {
    x.accept = x.accept === 'yes'
    x.reason = x.reason?.trim() || x.template
    check(x.accept || x.reason, 'Укажите причину отказа')
  }
  if (op === 'send') {
    f.dataset.nonce ||= crypto.randomUUID()
    x.nonce = f.dataset.nonce
  }
  await sync(x)
  if (op === 'send') {
    f.reset()
    delete f.dataset.nonce
    return updateChat(
      V.threads.find((t) => t.id === id),
      true,
    )
  }
  close()
  if (op === 'reply') {
    page = 'chats'
    render()
    drawChat(existing(ad(id)))
    return
  }
  if (op === 'post') {
    page = 'me'
    render()
  }
  toast(
    op === 'verify'
      ? x.accept
        ? 'Верификация подтверждена'
        : 'Заявка отклонена'
      : ['profile', 'post'].includes(op)
        ? 'Отправлено на проверку'
        : 'Сохранено',
  )
}
document.addEventListener('click', async (ev) => {
  const el = ev.target.closest('[data-act]')
  if (!el) return
  el.disabled = true
  try {
    await click(el.dataset.act, el.dataset.id)
  } catch (err) {
    if (!err.shown) toast(err.message)
  } finally {
    el.disabled = false
  }
})
document.addEventListener('submit', async (ev) => {
  ev.preventDefault()
  if (sending) return
  sending = true
  const submitter = ev.submitter
  if (submitter) submitter.setAttribute('aria-busy', 'true')
  try {
    await submit(ev.target)
  } catch (err) {
    if (!err.shown) toast(err.message)
  } finally {
    if (submitter) submitter.removeAttribute('aria-busy')
    sending = false
  }
})
if (demo) seed()
sync().catch((err) => {
  if (!err.shown) {
    if ($('.splash'))
      M.innerHTML =
        empty('Не удалось загрузить YouChoose. Проверьте подключение.') +
        '<a href="">Повторить</a>'
    else toast(err.message)
  }
})
if (!demo)
  setInterval(async () => {
    if (
      document.hidden ||
      sending ||
      !V ||
      (D.open && !thread) ||
      (page === 'admin' && document.querySelector('main form'))
    )
      return
    const id = thread
    try {
      await sync(id ? { op: 'seen', id } : { op: 'activity' })
      if (id && id === thread) updateChat(V.threads.find((t) => t.id === id))
    } catch (err) {
      if (id) close()
      if (!err.shown) toast(err.message)
    }
  }, 5000)
