import { makeShowcase } from './showcase.js'
import {
  avatarArt,
  avatarGroupsFor,
  avatarRecipe,
  defaultAvatar,
  randomAvatar,
  portraitLooks,
} from './avatar.js'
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
  previewStaffFeed,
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

const languageKey = 'youchoose.language'
let language = 'ru'
try {
  if (localStorage.getItem(languageKey) === 'en') language = 'en'
} catch {}
const labelsEN = new Map(
  Object.entries({
    Объявления: 'Listings',
    Рассылки: 'Broadcasts',
    Обзор: 'Overview',
    Проверки: 'Reviews',
    Жалобы: 'Reports',
    Участники: 'Members',
    Тарифы: 'Plans',
    Промокоды: 'Promo codes',
    Финансы: 'Finances',
    Журнал: 'Audit log',
    'Разовые встречи': 'One-time meetups',
    Содержание: 'Ongoing arrangements',
    'Видео нужно записать заново': 'Please record a new video',
    'Не видно лица': 'Face not visible',
    'Задание не выполнено': 'Prompt was not followed',
    'Исправьте описание': 'Update the description',
    Владелец: 'Owner',
    Администратор: 'Admin',
    Модератор: 'Moderator',
    Поддержка: 'Support',
    Маркетолог: 'Marketer',
    Участник: 'Member',
    'Поверните голову вправо и моргните': 'Turn your head right and blink',
    'Поверните голову влево и моргните': 'Turn your head left and blink',
    'Поднимите два пальца рядом с лицом и моргните':
      'Hold up two fingers next to your face and blink',
    'Коснитесь подбородка и моргните': 'Touch your chin and blink',
    'Не удалось подтвердить подпись Telegram':
      'Could not verify the Telegram signature',
    'Не удалось подтвердить подпись Telegram. Откройте приложение кнопкой под ответом бота на /start.':
      'Telegram signature could not be verified. Send /start to the bot and use the button in its reply.',
    'Заполните анкету и подтвердите согласие':
      'Complete your profile and confirm consent',
    'Сначала заполните анкету': 'Complete your profile first',
    'Обновите задание': 'Refresh the recording prompt',
    'Запишите новое видео': 'Record a new video',
    'Видео слишком большое': 'The video is too large',
    'Запись повреждена': 'The recording is damaged',
    'Нужно пятисекундное видео': 'Please record a five-second video',
    'Не удалось прочитать запись. Запишите видео ещё раз':
      'Could not read the recording. Record it again.',
    'Формат записи не поддерживается. Используйте MP4 или WebM':
      'Unsupported recording format. Use MP4 or WebM.',
    'Заявка недоступна или уже обработана':
      'This request is unavailable or has already been processed',
    'Видео не найдено. Попросите записать его заново.':
      'Video not found. Ask the member to record it again.',
    'Доступ приостановлен': 'Access suspended',
    'Нет доступа': 'Access denied',
    'Проверьте данные': 'Check the details',
    'Выберите допустимые настройки аватара': 'Choose valid avatar settings',
    'Приём оплаты не настроен': 'Payments are not configured',
    Недоступно: 'Unavailable',
    'Запрос не выполнен. Проверьте подключение и настройки.':
      'Request failed. Check your connection and settings.',
    'Подпись Telegram устарела. Откройте мини-приложение заново.':
      'Your Telegram session expired. Reopen the Mini App.',
    'Откройте приложение заново в Telegram.': 'Reopen the app in Telegram.',
  }),
)
const tr = (ru, en = labelsEN.get(ru)) => (language === 'en' ? (en ?? ru) : ru)
let signedOutView
function applyLanguage() {
  document.documentElement.lang = language
  document.title = tr('YouChoose · Объявления', 'YouChoose · Listings')
}
applyLanguage()
function languagePicker() {
  const name = tr('Язык интерфейса', 'Interface language')
  return (
    '<details class="language-picker"><summary aria-label="' +
    name +
    ': ' +
    (language === 'ru' ? 'Русский' : 'English') +
    '"><span>' +
    language.toUpperCase() +
    '</span>' +
    ic('chevron') +
    '</summary>' +
    '<div class="language-options" role="group" aria-label="' +
    name +
    '">' +
    [
      ['ru', 'Русский'],
      ['en', 'English'],
    ]
      .map(
        ([id, label]) =>
          '<button type="button" lang="' +
          id +
          '" aria-pressed="' +
          (id === language) +
          '" data-act="language" data-id="' +
          id +
          '">' +
          label +
          (id === language ? ic('check') : '') +
          '</button>',
      )
      .join('') +
    '</div></details>'
  )
}
function signedOutHeader() {
  H.innerHTML =
    '<div><div class="brand">' +
    logo +
    '</div><div class="header-tools"><span class="age">18+</span>' +
    languagePicker() +
    '</div></div>'
}

const e = (x) =>
    String(x ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
  date = (t) =>
    t
      ? new Date(t).toLocaleDateString(language === 'en' ? 'en-GB' : 'ru-RU')
      : '—',
  time = (t) =>
    new Date(t).toLocaleString(language === 'en' ? 'en-GB' : 'ru-RU', {
      dateStyle: 'short',
      timeStyle: 'short',
    }),
  money = (n) => Number(n).toLocaleString(language === 'en' ? 'en-GB' : 'ru-RU')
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
  edit: 'M13 6l5 5M4 20l5-1L20 8l-4-4L5 15z',
  me: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 8 0 0 1 16 0',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  filter:
    'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  x: 'M6 6l12 12M6 18 18 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6-6-6 6 6 6',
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
const sexes = {
    get w() {
      return tr('Женщина', 'Female')
    },
    get m() {
      return tr('Мужчина', 'Male')
    },
  },
  plans = {
    get base() {
      return tr('Основной', 'Basic')
    },
    premium: 'Premium',
  },
  statuses = {
    get new() {
      return tr('Новая', 'New')
    },
    get approved() {
      return tr('Одобрено', 'Approved')
    },
    get pending() {
      return tr('На проверке', 'Under review')
    },
    get rejected() {
      return tr('Отклонено', 'Rejected')
    },
    get archived() {
      return tr('В архиве', 'Archived')
    },
    get removed() {
      return tr('Снято', 'Unlisted')
    },
    get paid() {
      return tr('Оплачено', 'Paid')
    },
    get closed() {
      return tr('Закрыто', 'Closed')
    },
    get hold() {
      return tr('Нужна сверка', 'Needs reconciliation')
    },
    get refunded() {
      return tr('Возврат', 'Refunded')
    },
  }
const currencies = Object.fromEntries(
  ['USD', 'EUR', 'RUB', 'AED', ...Intl.supportedValuesOf('currency')].map(
    (c) => [c, c],
  ),
)

// A single twisted bundle of fine heart contours, used on the entry screen.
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
const feedHeart =
  '<img class="heart feed-heart" src="/feed-heart.webp" width="432" height="432" alt="" aria-hidden="true" decoding="async">'
const logo = '<img class="logo" src="/youchoose.jpg" alt="YouChoose">'
function welcome(message, action, extra = '') {
  return `<div class="welcome"><div class="intro">${heart}
    <h1>YouChoose</h1><p>${message}</p></div>
    <div class="actions">${action}${extra}</div></div>`
}
let avatarDraft, avatarBefore, avatarGroup, staffAvatarTarget
let avatarHistory = []
let portraitId = 0
// IDs must be unique when two portraits with different gradients share a page.
const portrait = (recipe, sex) =>
  avatarArt(recipe, tr('Аватар', 'Avatar'), sex, ++portraitId)
function setPortrait(next) {
  if (JSON.stringify(avatarDraft) === JSON.stringify(next)) return
  avatarHistory.push(avatarDraft)
  if (avatarHistory.length > 40) avatarHistory.shift()
  avatarDraft = next
}
const avatarEditorPerson = () =>
  staffAvatarTarget
    ? staffAvatarPerson(staffAvatarTarget)
    : V.me.sex
      ? V.me
      : V.me.draft || V.me
const avatarLabel = ({ ru, en }) => tr(ru, en)
function openAvatar(testSex = null) {
  staffAvatarTarget = testSex
  const person = avatarEditorPerson()
  avatarBefore = testSex
    ? staffAvatarDrafts[testSex] || defaultAvatar(staffAvatarPerson(testSex))
    : avatarRecipe(V.me.avatar, person.sex) || defaultAvatar(person)
  avatarDraft = { ...avatarBefore }
  avatarHistory = []
  avatarGroup = 'looks'
  modal(
    testSex
      ? tr('Аватар для теста', 'Test avatar')
      : tr('Редактор аватара', 'Avatar editor'),
    '<div id="avatarEditor" class="avatar-editor">' +
      '<div class="avatar-stage"></div><div class="avatar-scroll" role="region" tabindex="0" aria-label="' +
      tr('Настройки аватара', 'Avatar options') +
      '"><div class="avatar-scroll-content stack"></div></div>' +
      '<div class="avatar-footer">' +
      b(tr('Сбросить', 'Reset'), 'avatarReset', '', 'outline') +
      b(
        testSex
          ? tr('Применить для теста', 'Apply in preview')
          : tr('Сохранить аватар', 'Save avatar'),
        'avatarSave',
        '',
        'dark',
      ) +
      '</div></div>',
    'avatar-dialog',
  )
  drawAvatarEditor()
}
function drawAvatarEditor({ resetScroll = false } = {}) {
  const scroller = $('#avatarEditor .avatar-scroll')
  const box = scroller?.querySelector('.avatar-scroll-content')
  if (!box) return
  const scrollTop = resetScroll ? 0 : scroller.scrollTop
  const { sex } = avatarEditorPerson()
  const avatarGroups = [
    { id: 'looks', ru: 'Идеи', en: 'Looks', fields: [] },
    ...avatarGroupsFor(sex).map((g) =>
      g.id === 'style' ? { ...g, ru: 'Стиль', en: 'Style' } : g,
    ),
  ]
  const group = avatarGroups.find((category) => category.id === avatarGroup)
  const pressed = (selected) => ' aria-pressed="' + selected + '"'
  const groups = avatarGroups
    .map(
      (category) =>
        '<button type="button" class="avatar-tab" data-act="avatarGroup" data-id="' +
        category.id +
        '"' +
        pressed(category.id === avatarGroup) +
        '>' +
        avatarLabel(category) +
        '</button>',
    )
    .join('')
  const fields =
    group.id === 'looks'
      ? '<div class="portrait-intro"><strong>' +
        tr('Готовые образы', 'Choose a look') +
        '</strong><small>' +
        tr('Любую деталь можно изменить', 'Customize every detail') +
        '</small></div><div class="portrait-grid">' +
        portraitLooks(sex)
          .map(({ recipe, ru, en }, i) => {
            const selected =
              JSON.stringify(recipe) === JSON.stringify(avatarDraft)
            return (
              '<button type="button" class="portrait-tile" data-act="avatarLook" data-id="' +
              i +
              '"' +
              pressed(selected) +
              '>' +
              portrait(recipe, sex) +
              '<span>' +
              tr(ru, en) +
              '</span></button>'
            )
          })
          .join('') +
        '</div>'
      : group.fields
          .map((field) => {
            const label = avatarLabel(field)
            const illustrated = [
              'face',
              'hair',
              'beard',
              'collar',
              'glasses',
              'jewels',
            ].includes(field.key)
            const current = avatarDraft[field.key] ?? 0
            return (
              '<fieldset class="avatar-field"><legend>' +
              label +
              '</legend>' +
              '<div class="avatar-options' +
              (illustrated
                ? ' avatar-options-pictures avatar-' + field.key
                : '') +
              '">' +
              field.options
                .map((option, i) => {
                  if (option.legacy) return ''
                  const name = avatarLabel(option)
                  const attrs =
                    ' data-act="avatarChoice" data-id="' +
                    field.key +
                    ':' +
                    i +
                    '"' +
                    pressed(current === i)
                  if (illustrated) {
                    const thumb = portrait(
                      { ...avatarDraft, [field.key]: i },
                      sex,
                    ).replace(
                      'viewBox="0 0 200 200"',
                      field.key === 'collar'
                        ? 'viewBox="24 56 152 152"'
                        : 'viewBox="26 15 148 156"',
                    )
                    return (
                      '<button type="button" class="avatar-choice-picture"' +
                      attrs +
                      '><span class="avatar-choice-art" aria-hidden="true">' +
                      thumb +
                      '</span><span>' +
                      e(name) +
                      '</span></button>'
                    )
                  }
                  return option.color
                    ? '<button type="button" class="avatar-swatch" aria-label="' +
                        e(name) +
                        '" title="' +
                        e(name) +
                        '"' +
                        attrs +
                        '><i style="--swatch:' +
                        option.color +
                        '"></i></button>'
                    : '<button type="button" class="avatar-chip"' +
                        attrs +
                        '>' +
                        e(name) +
                        '</button>'
                })
                .join('') +
              '</div>' +
              (field.options[0].color
                ? '<small class="avatar-tone-name">' +
                  e(avatarLabel(field.options[current])) +
                  '</small>'
                : '') +
              '</fieldset>'
            )
          })
          .join('')
  $('#avatarEditor .avatar-stage').innerHTML =
    '<div class="avatar-preview"><div class="portrait-frame">' +
    portrait(avatarDraft, sex) +
    '</div><div class="portrait-tools">' +
    '<button type="button" data-act="avatarUndo" ' +
    (!avatarHistory.length ? 'disabled' : '') +
    '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4 3 9l5 5M3 9h11a6 6 0 1 1 0 12h-2"/></svg><span>' +
    tr('Назад', 'Undo') +
    '</span></button>' +
    b(
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"/></svg><span>' +
        tr('Случайно', 'Shuffle') +
        '</span>',
      'avatarRandom',
      '',
      'avatar-random',
    ) +
    '</div></div>' +
    (staffAvatarTarget || showcase
      ? '<small>' +
        tr('Только для предпросмотра', 'Only for this preview') +
        '</small>'
      : '') +
    '<div class="avatar-tabs" role="group" aria-label="' +
    tr('Разделы редактора', 'Editor categories') +
    '">' +
    groups +
    '</div>'
  box.innerHTML = '<div class="avatar-controls">' + fields + '</div>'
  scroller.scrollTop = scrollTop
}

function avatar(p) {
  const person = p?.sex ? p : p?.draft
  const saved = avatarRecipe(p?.avatar, person?.sex)
  if (saved) return portrait(saved, person?.sex)
  if (person?.sex)
    return portrait(defaultAvatar(person), person.sex).replace(
      'avatar-drawn',
      'avatar-drawn avatar-placeholder',
    )
  return '<span class="avatar account-placeholder">' + ic('me') + '</span>'
}
const params = new URLSearchParams(location.search)
const showcase = demo && location.pathname === '/demo'
let S,
  U,
  V,
  page =
    location.pathname === '/admin' || params.has('admin')
      ? 'admin'
      : web && location.pathname === '/subscribe'
        ? 'subscribe'
        : 'feed',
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
  if (showcase) {
    const { state, viewer } = makeShowcase(params.has('woman') ? 'w' : 'm')
    S = state
    U = viewer
    return
  }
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
      avatar: portraitLooks(i < 6 ? 'w' : 'm')[j].recipe,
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
  D.classList.remove('avatar-dialog')
  D.innerHTML = ''
}
D.oncancel = (ev) => {
  ev.preventDefault()
  close()
}
function modal(title, body, variant = '') {
  close()
  D.classList.toggle('avatar-dialog', variant === 'avatar-dialog')
  D.innerHTML =
    b(
      ic('x') +
        tr('<span class="sr">Закрыть</span>', '<span class="sr">Close</span>'),
      'close',
      '',
      'round close',
    ) +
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
function channelScreen(state) {
  close()
  ++seq
  V = null
  signedOutView = () => {
    document.body.className = 'entry'
    signedOutHeader()
    M.innerHTML = welcome(
      state === 'required'
        ? tr(
            'Подпишитесь на канал YouChoose, чтобы открыть приложение.',
            'Join the YouChoose channel to open the app.',
          )
        : tr(
            'Сейчас не удалось проверить подписку. Попробуйте ещё раз чуть позже.',
            'We could not check your membership. Please try again shortly.',
          ),
      '<a href="https://t.me/YouChooseone" target="_blank" rel="noopener" id="channelLink">' +
        ic('plane') +
        tr('Подписаться на канал', 'Join channel') +
        '</a>' +
        b(
          ic('check') + tr('Проверить подписку', 'Check membership'),
          'checkChannel',
          '',
          'channel-check',
        ),
      '<small>@YouChooseone</small>',
    )
    const link = $('#channelLink')
    if (tg?.openTelegramLink)
      link.onclick = (event) => {
        event.preventDefault()
        tg.openTelegramLink(link.href)
      }
  }
  signedOutView()
}
async function request(x) {
  if (demo) {
    if (x.op === 'previewStaffFeed')
      return { ads: previewStaffFeed(S, U, x.sex) }
    if (x.op === 'challenge')
      return {
        task: tr(
          'Поверните голову вправо и моргните',
          'Turn your head right and blink',
        ),
        token: 'demo',
      }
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
  if (!web && !r.ok && ['required', 'unavailable'].includes(v.channel)) {
    channelScreen(v.channel)
    throw Object.assign(new Error(v.error), { shown: true, channel: v.channel })
  }
  if (r.status === 401) {
    close()
    signedOutView = () => {
      document.body.className = 'entry'
      signedOutHeader()
      if (web && location.pathname === '/subscribe') {
        M.innerHTML =
          '<div class="narrow stack"><h1>' +
          tr('Подписки', 'Subscriptions') +
          '</h1>' +
          panel(
            document.documentElement.dataset.webLogin === 'off'
              ? '<p>' +
                  tr(
                    'Вход на сайте пока не настроен. Оплата недоступна.',
                    'Web sign-in is not set up yet. Payments are unavailable.',
                  ) +
                  '</p>'
              : '<p>' +
                  tr(
                    'Войдите тем же аккаунтом Telegram, с которого прошли проверку.',
                    'Sign in with the same Telegram account you used for verification.',
                  ) +
                  '</p>' +
                  '<a class="dark" href="/login?return=subscribe">' +
                  ic('plane') +
                  tr('Войти через Telegram', 'Sign in with Telegram') +
                  '</a>',
          ) +
          '</div>'
        return
      }
      M.innerHTML = welcome(
        tr(
          'Размещайте объявления и знакомьтесь по всему миру.',
          'Post listings and meet people around the world.',
        ),
        web
          ? '<a href="/login">' +
              ic('plane') +
              tr(' Войти через Telegram</a>', ' Sign in with Telegram</a>')
          : '<p>' +
              e(
                tr(v.error) ||
                  tr(
                    'Откройте приложение через /start в боте.',
                    'Send /start to the bot and open the app.',
                  ),
              ) +
              '</p>',
        '<small>' +
          ic('shield') +
          tr(
            ' Анкеты проходят ручную проверку</small>',
            ' Profiles are reviewed by a moderator</small>',
          ),
      )
    }
    signedOutView()
    V = null
    throw Object.assign(new Error(tr('Требуется вход', 'Sign-in required')), {
      shown: true,
    })
  }
  if (r.status === 403) {
    close()
    V = null
    signedOutView = () => {
      signedOutHeader()
      M.textContent = tr(v.error)
    }
    signedOutView()
  }
  if (!r.ok) throw Error(tr(v.error))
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
    signedOutView = null
    render()
  }
}
const unread = (t) =>
  t.messages.filter((m) => m.from !== V.me.id && !m.seen).length
const mine = () => V.ads.filter((a) => a.owner === V.me.id),
  ad = (id) =>
    V.ads.find((a) => a.id === id) || V.admin.ads?.find((a) => a.id === id)
const locationText = (p) => e(p.city) + ', ' + e(p.country)
function author(p, showPremium = true) {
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
    (p.profileVerified === false ||
    (p.status && p.status !== 'approved') ||
    p.task
      ? ''
      : tr(
          ' <span class="verified" aria-label="Анкета подтверждена">',
          ' <span class="verified" aria-label="Profile verified">',
        ) +
        ic('check') +
        '</span>') +
    '</strong> ' +
    (showPremium && p.premium === true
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
    ? tr('Сейчас', 'Just now')
    : m < 60
      ? m + tr(' мин назад', ' min ago')
      : m < 1440
        ? Math.floor(m / 60) + tr(' ч назад', ' h ago')
        : date(t)
}
const save = (a) =>
  b(
    ic('save') +
      '<span class="sr">' +
      (V.me.saved.includes(a.id)
        ? tr('Убрать из избранного', 'Remove from saved')
        : tr('В избранное', 'Save')) +
      '</span>',
    'save',
    a.id,
    'round ' + (V.me.saved.includes(a.id) ? 'saved' : ''),
  )
const existing = (a) =>
  V.threads.find((t) => t.ad === a.id && t.from === V.me.id)
const respond = (a) =>
  existing(a)
    ? b(tr('Открыть чат', 'Open chat'), 'chat', existing(a).id, 'dark')
    : b(tr('Откликнуться ', 'Reply ') + ic('arrow'), 'reply', a.id, 'dark')
function card(a, readOnly = false) {
  const mock = readOnly === 'demo'
  const preview = readOnly === true || mock
  const premium = a.author.subscribedPremium === true
  const byline = author(a.author, false)
  return (
    '<article class="card' +
    (premium ? ' card-premium' : '') +
    '"><div class="bar">' +
    (mock
      ? b(byline, 'staffDemoListing', a.id, 'plain') +
        '<button type="button" class="round demo-card-disabled" disabled aria-label="' +
        tr('Избранное недоступно в демо', 'Saving is disabled in this demo') +
        '">' +
        ic('save') +
        '</button>'
      : preview
        ? byline
        : b(byline, 'person', a.id, 'plain') + save(a)) +
    '</div>' +
    '<div class="formats">' +
    (premium
      ? '<span class="tag listing-premium">' + ic('sparkle') + 'Premium</span>'
      : '') +
    a.goals
      .map((g) => tag(tr(g), g === formats[0] ? 'single' : 'regular'))
      .join('') +
    '</div>' +
    '<div>' +
    (preview && !mock
      ? '<h3>' + e(a.title) + '</h3>'
      : b(
          '<h3>' + e(a.title) + '</h3>',
          mock ? 'staffDemoListing' : 'ad',
          a.id,
          'plain',
        )) +
    '<p>' +
    e(a.body) +
    '</p></div><small class="stamp">' +
    ic('clock') +
    ' ' +
    ago(a.bump) +
    (a.city !== a.author.city ? ' · ' + locationText(a) : '') +
    '</small><div class="bar foot">' +
    price(a) +
    (mock
      ? '<button type="button" class="dark demo-card-disabled" disabled>' +
        tr('Откликнуться', 'Reply') +
        ' ' +
        ic('arrow') +
        '</button>'
      : preview
        ? ''
        : respond(a)) +
    '</div></article>'
  )
}
const localDemoFeeds = new Map()
let staffFeedMode = null
let staffPreviewDemo = false
function demoCards(sex) {
  const view = sex === 'w' ? 'w' : 'm'
  if (!localDemoFeeds.has(view)) {
    const { state, viewer } = makeShowcase(view)
    localDemoFeeds.set(view, snapshot(state, viewer, false).ads)
  }
  return localDemoFeeds.get(view)
}
function staffDemoBanner(isDemo, action) {
  return (
    '<div class="demo-strip staff-demo-strip"><span><strong>' +
    (isDemo
      ? tr('Демо', 'Demo') +
        '</strong> · ' +
        tr(
          'Вымышленные объявления, видны только администратору',
          'Fictional listings, visible only to this admin',
        )
      : tr('Рабочая лента', 'Live feed') + '</strong>') +
    '</span>' +
    b(
      isDemo
        ? tr('Рабочая лента', 'Live feed')
        : tr('Показать демо', 'Show demo'),
      action,
      '',
      'outline',
    ) +
    '</div>'
  )
}
let staffPreviewSex = 'm'
let staffPreviewAds = []
let staffPreviewCategory = ''
let staffPreviewVersion = 0
let staffPreviewLoading = false
let staffPreviewError = ''
const staffAvatarDrafts = {}
const staffAvatarPerson = (sex) => ({ name: 'Preview', sex })
function staffPreview() {
  const view = staffPreviewSex
  const listing = (staffPreviewDemo ? demoCards(view) : staffPreviewAds).filter(
    (ad) => !staffPreviewCategory || ad.goals.includes(staffPreviewCategory),
  )
  const choices = [
    ['m', tr('Вид для мужчин', 'Men’s view')],
    ['w', tr('Вид для женщин', 'Women’s view')],
  ]
  return (
    '<div class="stack staff-preview">' +
    '<div class="bar staff-preview-heading"><h1>' +
    tr('Предпросмотр лент', 'Feed preview') +
    '</h1>' +
    b(tr('В управление', 'Back to admin'), 'go', 'admin', 'outline') +
    '</div>' +
    panel(
      '<div class="staff-preview-controls"><div class="stack"><div class="wrap">' +
        choices
          .map(([sex, label]) =>
            b(
              label,
              'staffPreviewView',
              sex,
              sex === view ? 'selected' : 'outline',
            ),
          )
          .join('') +
        '</div><small>' +
        tr(
          'Только просмотр. Твой профиль и объявления не меняются.',
          'Read only. Your profile and listings stay unchanged.',
        ) +
        '</small></div><div class="staff-avatar-sample">' +
        portrait(
          staffAvatarDrafts[view] || defaultAvatar(staffAvatarPerson(view)),
          view,
        ) +
        b(tr('Тест аватара', 'Test avatar'), 'staffAvatar', '', 'dark') +
        '</div></div>',
    ) +
    staffDemoBanner(staffPreviewDemo, 'togglePreviewDemo') +
    '<div class="wrap">' +
    ['', ...formats]
      .map((category) =>
        b(
          category ? tr(category) : tr('Все', 'All'),
          'staffPreviewCategory',
          category,
          category === staffPreviewCategory ? 'selected' : 'outline',
        ),
      )
      .join('') +
    '</div>' +
    (!staffPreviewDemo && staffPreviewLoading
      ? '<p role="status">' + tr('Загружаю ленту…', 'Loading feed…') + '</p>'
      : !staffPreviewDemo && staffPreviewError
        ? empty(e(staffPreviewError)) +
          b(tr('Повторить', 'Try again'), 'staffPreviewView', view)
        : listing.length
          ? '<div class="grid">' +
            listing
              .map((ad) => card(ad, staffPreviewDemo ? 'demo' : true))
              .join('') +
            '</div>'
          : empty(
              tr(
                'В этой ленте пока нет объявлений.',
                'No listings in this feed yet.',
              ),
            )) +
    '</div>'
  )
}
async function loadStaffPreview(sex) {
  if (!V?.staffAccess || !['m', 'w'].includes(sex)) return
  const n = ++staffPreviewVersion
  const changed = staffPreviewSex !== sex || page !== 'staffPreview'
  close()
  page = 'staffPreview'
  staffPreviewSex = sex
  if (changed) staffPreviewCategory = ''
  staffPreviewAds = []
  staffPreviewError = ''
  if (staffPreviewDemo) {
    staffPreviewLoading = false
    render()
    return
  }
  staffPreviewLoading = true
  render()
  try {
    const { ads } = await request({ op: 'previewStaffFeed', sex })
    if (n === staffPreviewVersion) staffPreviewAds = ads
  } catch (err) {
    if (n === staffPreviewVersion && !err.shown) staffPreviewError = err.message
  } finally {
    if (n === staffPreviewVersion) {
      staffPreviewLoading = false
      if (page === 'staffPreview' && V?.staffAccess) render()
    }
  }
}

function feed() {
  const staffHere = V.staffAccess && !demo && page === 'feed'
  const hasLive = V.ads.some((ad) => ad.owner !== V.me.id)
  const demoOverlay =
    staffHere &&
    (staffFeedMode === 'demo' || (staffFeedMode === null && !hasLive))
  if (V.staffAccess && !V.staffProfileReady && !demoOverlay)
    return (
      '<div class="narrow stack">' +
      panel(
        '<h2>' +
          tr('Режим пользователя', 'User view') +
          '</h2><p>' +
          tr(
            'Служебный доступ уже активен. Чтобы пользоваться лентой и публиковать объявления, заполни свою анкету 18+. Видео и подписка не нужны.',
            'Staff access is active. Complete your own 18+ profile to browse and post. No video or subscription is required.',
          ) +
          '</p>' +
          b(tr('Заполнить анкету', 'Complete profile'), 'profile', '', 'dark') +
          b(tr('Панель управления', 'Admin panel'), 'go', 'admin', 'link') +
          (staffHere
            ? b(
                tr('Показать демо', 'Show demo'),
                'toggleFeedDemo',
                '',
                'outline',
              )
            : ''),
      ) +
      '</div>'
    )
  const list = (demoOverlay ? demoCards(V.me.sex) : V.ads).filter(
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
      ? tr('Ваша коллекция', 'Your collection')
      : e(
          [filter.city, filter.country].filter(Boolean).join(', ') ||
            tr('Весь мир', 'Worldwide'),
        )) +
    '</div><h1>' +
    (page === 'saved'
      ? tr('Избранное', 'Saved')
      : tr('Объявления', 'Listings')) +
    '</h1></div>' +
    feedHeart +
    '</div>' +
    (showcase
      ? '<div class="demo-strip"><span><strong>' +
        tr('Демо', 'Demo') +
        '</strong> · ' +
        tr(
          'Все объявления и профили вымышлены',
          'All listings and profiles are fictional',
        ) +
        '</span><a href="' +
        (params.has('woman') ? '/demo' : '/demo?woman') +
        '">' +
        (params.has('woman')
          ? tr('Вид для мужчин', 'Men’s view')
          : tr('Вид для женщин', 'Women’s view')) +
        '</a></div>'
      : staffHere
        ? staffDemoBanner(demoOverlay, 'toggleFeedDemo')
        : '') +
    '<div class="tools"><div class="tabs">' +
    ['', ...formats]
      .map((g) =>
        b(
          g
            ? tr(g, g === formats[0] ? 'One-time' : 'Ongoing')
            : tr('Все', 'All'),
          'goal',
          g,
          g === goal ? 'selected' : '',
        ),
      )
      .join('') +
    '</div>' +
    b(
      ic('filter') +
        tr('<span>Фильтры</span>', '<span>Filters</span>') +
        (Object.values(filter).some(Boolean) ? ' •' : ''),
      'filters',
      '',
      'outline filter',
    ) +
    '</div><div class="grid">' +
    (list.map((ad) => card(ad, demoOverlay ? 'demo' : false)).join('') ||
      (goal || Object.values(filter).some(Boolean)
        ? empty(
            tr(
              'По этим фильтрам ничего не нашлось',
              'No listings match these filters',
            ),
            'filter',
          ) + b(tr('Сбросить фильтры', 'Clear filters'), 'reset')
        : page === 'saved'
          ? empty(
              tr(
                'Нажмите на закладку в объявлении, чтобы сохранить его здесь.',
                'Bookmark a listing to save it here.',
              ),
              'save',
            )
          : empty(
              tr(
                'Здесь пока нет объявлений. Создайте первое.',
                'No listings yet. Create the first one.',
              ),
              'feed',
            ) +
            b(
              tr('Создать объявление', 'Create listing'),
              'post',
              '',
              'dark',
            ))) +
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
          ['feed', tr('Лента', 'Feed')],
          ['save', tr('Избранное', 'Saved')],
          ['add', tr('Создать', 'Create')],
          ['chat', tr('Чаты', 'Chats') + (n ? ' · ' + n : '')],
          ['me', tr('Профиль', 'Profile')],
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
    '<div class="header-tools">' +
    (V.staffAccess
      ? b(
          ic(page === 'admin' ? 'feed' : 'shield') +
            '<span>' +
            (page === 'admin'
              ? tr('Режим пользователя', 'User view')
              : tr('Управление', 'Admin')) +
            '</span>',
          'go',
          page === 'admin' ? 'feed' : 'admin',
          'staff-toggle',
        )
      : '') +
    languagePicker() +
    (entry && !demo
      ? '<span class="age">18+</span>'
      : b(
          (entry ? '<span class="age">18+</span>' : avatar(u)) +
            '<span>' +
            (entry
              ? ''
              : demo
                ? tr('Демо', 'Demo')
                : e(u.name || tr('Профиль', 'Profile'))) +
            '</span>' +
            ic('chevron'),
          'menu',
          '',
          'account',
        )) +
    '</div></div>'
  if (page === 'subscribe' && web && !demo) {
    M.innerHTML =
      '<div class="narrow stack"><h1>' +
      tr('Подписки', 'Subscriptions') +
      '</h1>' +
      billingView() +
      b(tr('В профиль', 'Back to profile'), 'go', 'me', 'outline') +
      '</div>'
  } else if (entry) {
    M.innerHTML = welcome(
      u.draft
        ? tr(
            'Анкета сохранена. Осталось записать короткое видео для модератора.',
            'Profile saved. Record a short video for the moderator.',
          )
        : tr(
            'Размещайте объявления и знакомьтесь по всему миру.',
            'Post listings and meet people around the world.',
          ),
      u.draft
        ? b(
            tr('Продолжить верификацию', 'Continue verification') + ic('arrow'),
            'verification',
          ) +
            b(tr('Изменить анкету', 'Edit profile'), 'profile', '', 'link') +
            b(
              tr('Настроить аватар', 'Customize avatar'),
              'editAvatar',
              '',
              'link',
            )
        : b(tr('Создать анкету', 'Create profile') + ic('arrow'), 'profile'),
      '<small>' +
        ic('shield') +
        ' ' +
        (u.draft
          ? tr(
              'Видео увидит только модератор',
              'Only moderators can see the video',
            )
          : tr(
              'Видеопроверка после заполнения анкеты',
              'Complete your profile before recording a video',
            )) +
        '</small>' +
        (u.role !== 'user'
          ? b(tr('Панель управления', 'Admin panel'), 'go', 'admin', 'link')
          : '') +
        b(tr('Настройки', 'Settings'), 'settingsMenu', '', 'link'),
    )
  } else if (page === 'admin' && u.role !== 'user') {
    M.innerHTML = admin()
  } else if (page === 'staffPreview' && V.staffAccess)
    M.innerHTML = staffPreview()
  else if (page === 'me' || !V.access) M.innerHTML = profile()
  else if (page === 'chats')
    M.innerHTML =
      tr(
        '<div class="narrow stack"><h1>Чаты</h1>',
        '<div class="narrow stack"><h1>Chats</h1>',
      ) +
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
        empty(
          tr(
            'Откликнитесь на объявление, чтобы начать диалог.',
            'Reply to a listing to start a chat.',
          ),
          'chat',
        ) + b(tr('К объявлениям', 'Browse listings'), 'go', 'feed', 'dark')) +
      '</div>'
  else M.innerHTML = feed()
}
const profileAvatarButton = () =>
  b(
    '<span class="profile-avatar-edit-icon">' +
      ic('edit') +
      '</span>' +
      '<span><strong>' +
      tr('Изменить аватар', 'Edit avatar') +
      '</strong><small>' +
      tr(
        'Готовые образы и свои настройки',
        'Choose a look or create your own',
      ) +
      '</small></span><span class="profile-avatar-edit-arrow">' +
      ic('arrow') +
      '</span>',
    'editAvatar',
    '',
    'profile-avatar-edit',
  )
function profile() {
  const u = V.me,
    L = V.limits
  const staffIntro = panel(
    (V.staffProfileReady
      ? author(u) + profileAvatarButton() + '<p>' + e(u.bio) + '</p>'
      : '') +
      '<div class="state">' +
      ic('shield') +
      '<span>' +
      tr(
        'Служебный доступ активен. Видео и подписка не нужны.',
        'Staff access is active. No video or subscription is required.',
      ) +
      '</span></div>' +
      b(
        V.staffProfileReady
          ? tr('Изменить свою анкету', 'Edit my profile')
          : tr('Заполнить свою анкету 18+', 'Complete my 18+ profile'),
        'profile',
        '',
        'dark',
      ) +
      b(tr('Панель управления', 'Admin panel'), 'go', 'admin'),
  )
  return (
    tr(
      '<div class="narrow stack"><h1>Мой профиль</h1>',
      '<div class="narrow stack"><h1>My profile</h1>',
    ) +
    (V.staffAccess
      ? staffIntro
      : panel(
          (u.name
            ? author(u) + profileAvatarButton() + '<p>' + e(u.bio) + '</p>'
            : tr(
                '<h2>Добро пожаловать в YouChoose</h2>',
                '<h2>Welcome to YouChoose</h2>',
              )) +
            (!u.name && u.draft ? profileAvatarButton() : '') +
            '<div class="state">' +
            ic(
              u.draft ? 'camera' : u.status === 'pending' ? 'clock' : 'shield',
            ) +
            '<span>' +
            e(
              u.draft
                ? tr(
                    'Анкета сохранена. Для отправки модератору пройдите видеопроверку.',
                    'Profile saved. Record a video to submit it for review.',
                  )
                : {
                    new: tr(
                      'Для входа заполните анкету и запишите пятисекундный видеокружок. Только для совершеннолетних.',
                      'Complete your profile and record a five-second video to get started. Adults only.',
                    ),
                    pending: tr(
                      u.sex === 'm'
                        ? 'Анкета на проверке. Оплата на сайте станет доступна после одобрения.'
                        : 'Анкета на проверке.',
                      u.sex === 'm'
                        ? 'Profile under review. Website checkout unlocks after approval.'
                        : 'Your profile is under review.',
                    ),
                    rejected: tr(u.reason),
                    approved: V.access
                      ? tr('Анкета подтверждена', 'Profile verified')
                      : tr(
                          V.paymentReviewPending
                            ? 'Платёж или заявка на доступ ждёт проверки администратора.'
                            : 'Анкета подтверждена. Чтобы открыть ленту, оформите основной доступ на сайте YouChoose.',
                          V.paymentReviewPending
                            ? 'An administrator is reviewing your payment or access request.'
                            : 'Profile approved. Activate basic access on the YouChoose website to open the feed.',
                        ),
                  }[u.status],
            ) +
            '</span></div>' +
            (u.draft
              ? b(
                  tr('Продолжить верификацию', 'Continue verification'),
                  'verification',
                  '',
                  'dark',
                )
              : '') +
            (u.status !== 'pending'
              ? b(
                  u.name || u.draft
                    ? tr('Изменить анкету', 'Edit profile')
                    : tr('Создать анкету', 'Create profile'),
                  'profile',
                  '',
                  u.draft || (!V.access && u.status === 'approved')
                    ? ''
                    : 'dark',
                )
              : b(tr('Обновить статус', 'Refresh status'), 'refresh')) +
            (u.status === 'approved'
              ? tr(
                  '<div class="membership"><div>Основной доступ<strong>',
                  '<div class="membership"><div>Basic access<strong>',
                ) +
                (u.sex === 'w'
                  ? tr('Бесплатно', 'Free')
                  : u.base > Date.now()
                    ? date(u.base)
                    : tr('Не подключён', 'Not active')) +
                '</strong></div><div>' +
                ic('sparkle') +
                ' Premium<strong>' +
                (u.premium
                  ? date(u.premium)
                  : tr('Не подключён', 'Not active')) +
                '</strong></div></div>' +
                (web
                  ? demo
                    ? b(
                        tr('Тарифы и оплата', 'Plans and payments'),
                        'billing',
                        '',
                        'gold',
                      )
                    : V.paymentReviewPending && !V.access
                      ? b(tr('Обновить статус', 'Refresh status'), 'refresh')
                      : '<a class="' +
                        (V.access ? 'gold' : 'dark') +
                        '" href="/subscribe">' +
                        (V.access
                          ? tr('Тарифы и оплата', 'Plans and payments')
                          : tr('Перейти к оплате', 'Continue to checkout')) +
                        '</a>'
                  : '')
              : '') +
            (u.role !== 'user'
              ? b(tr('Панель управления', 'Admin panel'), 'go', 'admin')
              : ''),
        )) +
    (V.access
      ? panel(
          tr(
            '<h2>Мои объявления</h2><div class="quotas">',
            '<h2>My listings</h2><div class="quotas">',
          ) +
            [
              [
                tr('Отклики за сутки', 'Replies per day'),
                V.used + ' / ' + (L[0] || '∞'),
              ],
              [
                tr('Активные объявления', 'Active listings'),
                tr('До ', 'Up to ') + L[1],
              ],
              [
                tr('Публикации за 30 дней', 'Listings in 30 days'),
                tr('До ', 'Up to ') + L[2],
              ],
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
            b(
              ic('add') + tr('Создать объявление', 'Create listing'),
              'post',
              '',
              'dark',
            ) +
            mine()
              .map(
                (a) =>
                  '<div class="stack line"><h3>' +
                  e(a.title) +
                  '</h3><small>' +
                  statuses[a.status] +
                  (a.hidden ? tr(' · Скрыто', ' · Hidden') : '') +
                  tr(' · До ', ' · Up to ') +
                  date(a.until) +
                  tr(' · Просмотры ', ' · Views ') +
                  a.views +
                  tr(' · Отклики ', ' · Replies ') +
                  a.replies +
                  '</small>' +
                  e(a.reason) +
                  wrap(
                    b(tr('Изменить', 'Edit'), 'post', a.id) +
                      b(
                        a.hidden
                          ? tr('Показать', 'Show')
                          : tr('Скрыть', 'Hide'),
                        'hide',
                        a.id,
                      ) +
                      b(tr('Поднять', 'Bump'), 'bump', a.id) +
                      b(tr('В архив', 'Archive'), 'archive', a.id),
                  ) +
                  '</div>',
              )
              .join(''),
        )
      : '') +
    (u.status === 'pending'
      ? ''
      : panel(tr('<h3>Настройки</h3>', '<h3>Settings</h3>') + settings(u))) +
    '</div>'
  )
}
function settings(u) {
  return (
    V.blocked
      .map((p) =>
        b(tr('Разблокировать · ', 'Unblock · ') + e(p.name), 'unblock', p.id),
      )
      .join('') +
    (web && !demo ? b(tr('Выйти', 'Sign out'), 'logout') : '') +
    (u.role === 'user'
      ? b(tr('Удалить аккаунт', 'Delete account'), 'delete', '', 'danger')
      : '') +
    tr(
      '<small>Команды бота</small><div class="quotas"><div class="bar">Уведомления <strong>/on</strong></div><div class="bar">Рассылки <strong>/news</strong></div><div class="bar">Отключить всё <strong>/off</strong></div></div>',
      '<small>Bot commands</small><div class="quotas"><div class="bar">Notifications <strong>/on</strong></div><div class="bar">Broadcasts <strong>/news</strong></div><div class="bar">Turn everything off <strong>/off</strong></div></div>',
    )
  )
}
const geo = (p = {}, optional = false) =>
  pair(
    inp(
      'country',
      tr('Страна', 'Country'),
      p.country,
      'text',
      optional ? '' : 'required',
    ),
    inp(
      'city',
      tr('Город', 'City'),
      p.city,
      'text',
      optional ? '' : 'required',
    ),
  )
function post(a = {}) {
  modal(
    a.id
      ? tr('Изменить объявление', 'Edit listing')
      : tr('Новое объявление', 'New listing'),
    form(
      'post',
      inp(
        'title',
        tr('Заголовок', 'Title'),
        a.title,
        'text',
        tr(
          'required maxlength="90" placeholder="Например, вечер в Петербурге"',
          'required maxlength="90" placeholder="For example, an evening in St. Petersburg"',
        ),
      ) +
        area('body', tr('Описание', 'Description'), a.body, 1200) +
        geo(a.id ? a : V.me) +
        tr(
          '<fieldset><legend>Формат знакомства <small>Можно оба</small></legend>',
          '<fieldset><legend>Type of connection <small>You can select both</small></legend>',
        ) +
        formats
          .map((g) => tick('goals', tr(g), a.goals?.includes(g), g))
          .join('') +
        '</fieldset>' +
        pair(
          inp(
            'amount',
            tr('Бюджет', 'Budget'),
            a.amount,
            'number',
            'required min="1"',
          ),
          sel(
            'currency',
            tr('Валюта', 'Currency'),
            currencies,
            a.currency || 'USD',
          ),
        ) +
        tr('<small>Публикация на ', '<small>Listed for ') +
        V.limits[3] +
        tr(
          ' дней после ручной проверки. Изменения тоже проходят проверку.</small>',
          ' days after approval. Edits are reviewed too.</small>',
        ),
      tr('Отправить на проверку', 'Submit for review'),
      a.id,
    ),
  )
}
function paymentLabel(o) {
  if (o.status === 'paid' && o.review === 'pending')
    return o.amount
      ? tr('Оплачено · ждёт выдачи доступа', 'Paid · awaiting access approval')
      : tr(
          'Заявка на доступ · ждёт решения',
          'Access request · awaiting approval',
        )
  if (o.status === 'paid' && o.review === 'granted')
    return tr('Доступ выдан', 'Access granted')
  return statuses[o.status] || e(o.status)
}
function billingView() {
  const z = V.billing,
    u = V.me
  if (!z || u.status !== 'approved' || V.staffAccess)
    return panel(
      '<p>' +
        (V.staffAccess
          ? tr(
              'Служебный доступ не требует подписки.',
              'Staff access does not require a subscription.',
            )
          : tr(
              'Подписка доступна после одобрения анкеты.',
              'Subscriptions are available after profile approval.',
            )) +
        '</p>',
    )
  return (
    '<p>' +
    tr(
      '30 дней без автосписания. После подтверждения платежа доступ выдаёт администратор.',
      '30 days, no automatic renewal. An administrator grants access after payment confirmation.',
    ) +
    '</p>' +
    (!demo && !z.paymentReady
      ? panel(
          '<p>' +
            tr(
              'Приём платежей пока не подключён.',
              'Payments are not set up yet.',
            ) +
            '</p>',
        )
      : '') +
    Object.keys(plans)
      .filter((k) => (k === 'base' ? u.sex === 'm' : V.access))
      .map((k) => {
        const existing = z.orders.some(
          (o) =>
            o.plan === k &&
            (['new', 'pending', 'hold'].includes(o.status) ||
              (o.status === 'paid' && o.review === 'pending')),
        )
        return panel(
          '<h3>' +
            plans[k] +
            ' · ' +
            money((z[k] * (100 - z.discount)) / 100) +
            ' USDT</h3>' +
            (existing
              ? ''
              : form(
                  'quote',
                  inp('code', tr('Промокод', 'Promo code'), '', 'text', ''),
                  z.paymentReady || demo
                    ? tr('Рассчитать стоимость', 'Get price')
                    : tr('Проверить промокод', 'Check promo code'),
                  k,
                )),
        )
      })
      .join('') +
    z.orders
      .map((o) =>
        panel(
          '<strong>' +
            plans[o.plan] +
            ' · ' +
            money(o.amount) +
            ' USDT</strong><small>' +
            date(o.created) +
            ' · ' +
            paymentLabel(o) +
            '</small>' +
            (z.paymentReady && o.url && o.status === 'pending'
              ? '<a class="dark" href="' +
                e(o.url) +
                '">' +
                tr('Перейти к оплате', 'Continue to payment') +
                '</a>'
              : ''),
        ),
      )
      .join('') +
    (z.paymentReady &&
    z.orders.some((o) => ['new', 'pending', 'hold'].includes(o.status))
      ? b(tr('Проверить оплату', 'Check payment'), 'refreshBill')
      : '')
  )
}
function billing() {
  if (page === 'subscribe') return close()
  modal(tr('Подписки', 'Subscriptions'), billingView())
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
    status.textContent =
      tr(challenge.task) + tr(' · Приготовьтесь', ' · Get ready')
    await new Promise((r) => setTimeout(r, 2200))
    if (!video.isConnected) return
    recorder.start()
    let start = Date.now()
    video.parentElement.classList.add('recording')
    const counter = setInterval(
      () =>
        (status.textContent =
          tr(challenge.task) +
          ' · ' +
          Math.max(1, 5 - Math.floor((Date.now() - start) / 1000)) +
          tr(' с', ' s')),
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
    status.textContent = tr(
      'Кружок записан, но ещё не отправлен. Подтвердите согласие и нажмите «Отправить».',
      'The video is recorded but not yet sent. Give consent and tap Submit.',
    )
    button.textContent = tr('Перезаписать', 'Record again')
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
        : tr(
            'Не удалось записать видео. Проверьте доступ к камере и запишите кружок заново.',
            'Could not record the video. Check camera access and record again.',
          )
  } finally {
    button.disabled = false
  }
}
function edit() {
  const staff = V.staffAccess
  const u = (staff && V.staffProfileReady ? V.me : V.me.draft) || V.me
  modal(
    tr('Ваша анкета', 'Your profile'),
    form(
      staff ? 'saveStaffProfile' : 'saveDraft',
      (staff
        ? ''
        : tr(
            '<div class="steps">Шаг 1 из 2 · Расскажите о себе</div>',
            '<div class="steps">Step 1 of 2 · Tell us about yourself</div>',
          )) +
        inp(
          'name',
          tr('Имя или псевдоним', 'Name or nickname'),
          u.name,
          'text',
          tr(
            'required maxlength="40" placeholder="Как к вам обращаться?"',
            'required maxlength="40" placeholder="What should we call you?"',
          ),
        ) +
        pair(
          inp(
            'age',
            tr('Возраст', 'Age'),
            u.age,
            'number',
            'required min="18" max="110"',
          ),
          sel(
            'sex',
            tr('Пол', 'Gender'),
            V.me.sex ? { [V.me.sex]: sexes[V.me.sex] } : sexes,
            u.sex,
          ),
        ) +
        geo(u) +
        area('bio', tr('О себе', 'About you'), u.bio, 500) +
        tick(
          'adult',
          tr(
            'Мне исполнилось 18 лет. Согласен на сохранение анкеты.',
            'I am 18 or older and agree to have my profile saved.',
          ),
          false,
          '1',
          'required',
        ) +
        (staff
          ? ''
          : tr(
              '<small>Анкета сохранится как черновик. На следующем шаге понадобится камера.</small>',
              '<small>Your profile will be saved as a draft. You’ll need your camera for the next step.</small>',
            )),
      staff
        ? tr('Сохранить анкету', 'Save profile')
        : tr('Сохранить и продолжить', 'Save and continue'),
    ),
  )
}
function verification() {
  const u = V.me.draft
  if (!u) return edit()
  modal(
    tr('Видеопроверка', 'Video verification'),
    form(
      'profile',
      tr(
        '<div class="steps done">Шаг 2 из 2 · Анкета сохранена</div>',
        '<div class="steps done">Step 2 of 2 · Profile saved</div>',
      ) +
        '<div class="bar"><strong>' +
        e(u.name) +
        ', ' +
        u.age +
        '</strong>' +
        b(tr('Изменить', 'Edit'), 'profile') +
        '</div>' +
        tr(
          '<p>Запишите 5 секунд без звука. Повторите действие из подсказки над камерой.</p>',
          '<p>Record five seconds without audio. Follow the prompt above the camera.</p>',
        ) +
        tr(
          '<strong id="camera" aria-live="polite">Смотрите в камеру при хорошем освещении</strong><div class="lens">',
          '<strong id="camera" aria-live="polite">Look at the camera in good lighting</strong><div class="lens">',
        ) +
        ic('camera') +
        '<video playsinline muted></video></div>' +
        b(tr('Записать видеокружок', 'Record video'), 'record') +
        (demo
          ? b(
              tr('Использовать тестовую запись', 'Use test recording'),
              'mockVideo',
            )
          : '') +
        tr(
          '<small>Видео увидит только модератор. После проверки запись удалится из рабочей базы. ' +
            (u.sex === 'm'
              ? 'Оплата на сайте доступна после одобрения анкеты.'
              : 'После одобрения откроется лента.') +
            '</small>',
          '<small>Only moderators can see the video. It is deleted from the active database after review. ' +
            (u.sex === 'm'
              ? 'Website checkout unlocks after approval.'
              : 'The feed opens after approval.') +
            '</small>',
        ) +
        tick(
          'consent',
          tr(
            'Согласен на проверку видео и показ анкеты через объявления.',
            'I agree to video review and to my profile being shown through listings.',
          ),
          false,
          '1',
          'required',
        ) +
        tr(
          '<button id="submitProfile" class="dark" disabled>Отправить на проверку</button>',
          '<button id="submitProfile" class="dark" disabled>Submit for review</button>',
        ) +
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
        (m.seen ? tr(' · Прочитано', ' · Read') : '') +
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
        b(tr('Пожаловаться', 'Report'), 'reportChat', t.id) +
          b(tr('Заблокировать', 'Block'), 'blockChat', t.id, 'danger'),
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
      tr(
        '<small>Отклик отправлен. Дождитесь ответа автора.</small>',
        '<small>Reply sent. Wait for the author to respond.</small>',
      ) +
      (demo
        ? b(tr('Имитировать ответ', 'Simulate reply'), 'mockAnswer', t.id)
        : '')
  else if (!$('#composer form'))
    $('#composer').innerHTML = form(
      'send',
      tr(
        '<textarea aria-label="Сообщение" name="text" placeholder="Сообщение…" required maxlength="2000"></textarea>',
        '<textarea aria-label="Message" name="text" placeholder="Message…" required maxlength="2000"></textarea>',
      ),
      ic('plane') +
        tr('<span class="sr">Отправить</span>', '<span class="sr">Send</span>'),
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
    tr('Отклики за сутки (0 = без лимита)', 'Replies per day (0 = unlimited)'),
    tr('Активные объявления', 'Active listings'),
    tr('Публикации за 30 дней', 'Listings in 30 days'),
    tr('Срок объявления, дней', 'Listing duration, days'),
    tr('Поднятие через, ч', 'Bump interval, hours'),
  ]
    .map((l, i) => inp(key + i, l, L[i], 'number', 'required min="0"'))
    .join('')
const revenue = (os) =>
  money(os.filter((o) => o.status === 'paid').reduce((n, o) => n + o.amount, 0))
function adminNav(tabs) {
  const tile = (key) =>
    '<button type="button" class="admin-tab' +
    (key === section ? ' admin-tab-active' : '') +
    '" data-act="section" data-id="' +
    e(key) +
    '"' +
    (key === section ? ' aria-current="page"' : '') +
    '>' +
    e(tr(key)) +
    '</button>'
  const mainTabs = tabs.slice(0, 4)
  const moreTabs = tabs.slice(4)
  return (
    '<div class="admin-nav" role="navigation" aria-label="' +
    tr('Разделы управления', 'Admin sections') +
    '"><div class="admin-nav-grid">' +
    mainTabs.map(tile).join('') +
    '</div>' +
    (moreTabs.length
      ? '<details class="admin-more"><summary' +
        (moreTabs.includes(section) ? ' class="admin-more-active"' : '') +
        '><span>' +
        (moreTabs.includes(section)
          ? e(tr(section))
          : tr('Ещё разделы', 'More sections')) +
        '</span>' +
        ic('chevron') +
        '</summary><div class="admin-nav-grid admin-more-grid">' +
        moreTabs.map(tile).join('') +
        '</div></details>'
      : '') +
    '</div>'
  )
}
function adminHeading(A) {
  const hasPreview = !demo && V.staffAccess
  return (
    '<div class="admin-hero"><div class="admin-hero-top">' +
    '<span class="admin-eyebrow">' +
    ic('shield') +
    tr('Панель', 'Workspace') +
    '</span>' +
    b(ic('back') + tr('В ленту', 'Back to feed'), 'go', 'feed', 'admin-back') +
    '</div><h1>' +
    tr('Управление', 'Admin') +
    '</h1>' +
    (hasPreview
      ? '<div class="admin-quick-actions">' +
        b(
          ic('feed') +
            '<span>' +
            tr('Предпросмотр лент', 'Feed preview') +
            '</span>',
          'openStaffPreview',
          '',
          'admin-action dark',
        ) +
        '</div>'
      : '') +
    (V.rights.review && section !== 'Проверки' && A.profiles.length
      ? b(
          ic('camera') +
            tr('Видеопроверки', 'Video reviews') +
            '<span class="admin-review-count">' +
            A.profiles.length +
            '</span>',
          'section',
          'Проверки',
          'admin-review-link',
        )
      : '') +
    '</div>'
  )
}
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
            b(
              n + tr(' дн.', ' d'),
              'period',
              n,
              n === period ? 'selected' : '',
            ),
          )
          .join('') + b(tr('Фильтры', 'Filters'), 'analytics'),
      ) +
      stat([
        [tr('Участники', 'Members'), users.length],
        [tr('Мужчины', 'Men'), users.filter((p) => p.sex === 'm').length],
        [tr('Женщины', 'Women'), users.filter((p) => p.sex === 'w').length],
        [
          tr('Онлайн · 5 мин', 'Online · last 5 min'),
          users.filter((p) => p.last > Date.now() - 300000).length,
        ],
        [
          tr('Активные за период', 'Active in period'),
          users.filter((p) => p.last >= since).length,
        ],
        [tr('Новые', 'New'), days.reduce((a, b) => a + b, 0)],
        [
          tr('Основная подписка', 'Basic subscription'),
          users.filter((p) => p.base > Date.now() && p.sex === 'm').length,
        ],
        ['Premium', users.filter((p) => p.premium > Date.now()).length],
        [tr('Доход · USDT', 'Revenue · USDT'), revenue(orders)],
        [
          tr('На проверке · все', 'Under review · total'),
          A.profiles.length +
            A.ads.filter((a) => a.status === 'pending').length,
        ],
        [
          tr('Жалобы · все', 'Reports · total'),
          A.reports.filter((r) => r.open).length,
        ],
        [tr('Объявления', 'Listings'), users.reduce((n, p) => n + p.ads, 0)],
        [tr('Отклики · все', 'Replies · total'), A.totals.replies],
        [tr('Опубликовано · все', 'Published · total'), A.totals.ads],
      ]) +
      panel(
        tr('<h3>Регистрации по дням</h3>', '<h3>Daily sign-ups</h3>') +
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
        b(tr('Обновить заявки', 'Refresh requests'), 'refresh') +
          tag(tr('На проверке: ', 'Under review: ') + A.profiles.length),
      ) +
      (V.staffAccess
        ? ''
        : V.me.status === 'pending'
          ? panel(
              tr(
                '<strong>Ваша анкета отправлена на проверку</strong><small>Своё видео нельзя проверить с этого аккаунта. Заявка видна другому модератору.</small>',
                '<strong>Your profile was submitted for review</strong><small>You cannot review your own video. Another moderator can see the request.</small>',
              ),
            )
          : V.me.draft
            ? panel(
                tr(
                  '<strong>Ваша анкета ещё не отправлена</strong><small>Отправьте кружок после записи. Своё видео проверяет другой модератор.</small>',
                  '<strong>Your profile has not been submitted</strong><small>Submit your video after recording it. Another moderator will review it.</small>',
                ) +
                  b(
                    tr('Продолжить верификацию', 'Continue verification'),
                    'verification',
                    '',
                    'dark',
                  ),
              )
            : '') +
      (A.profiles.length
        ? ''
        : empty(
            tr(
              'Нет заявок с видео. Анкета появится здесь после отправки видеокружка. Свою заявку подтверждает другой модератор.',
              'No video requests. Profiles appear here after the video is submitted. Another moderator must approve your own request.',
            ),
          )) +
      A.profiles
        .map((p) =>
          panel(
            author(p) +
              '<p>' +
              e(p.bio) +
              '</p>' +
              b(
                tr('Открыть видеокружок', 'Open verification video'),
                'verify',
                p.id,
                'dark',
              ),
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
            a.goals.map((g) => e(tr(g))).join(', ') +
            ' · ' +
            statuses[a.status] +
            (a.status === 'pending'
              ? b(tr('Рассмотреть', 'Review'), 'moderate', a.id)
              : b(tr('Снять публикацию', 'Unlist'), 'removeAd', a.id)),
        ),
      )
      .join('')
  if (section === 'Жалобы')
    body = A.reports
      .map((r) =>
        panel(
          '<strong>' +
            e(
              A.ads.find((a) => a.id === r.ad)?.title ||
                tr('Объявление удалено', 'Listing deleted'),
            ) +
            tr(
              '</strong><small>На участника ',
              '</strong><small>Against member ',
            ) +
            e(r.owner) +
            ' · ' +
            time(r.at) +
            '</small><p>' +
            e(r.reason) +
            '</p>' +
            (r.open
              ? b(tr('Закрыть жалобу', 'Close report'), 'resolve', r.id)
              : tr('Закрыто', 'Closed')),
        ),
      )
      .join('')
  if (section === 'Участники')
    body =
      form(
        'lookup',
        inp(
          'q',
          tr(
            'Имя, Telegram ID или @username',
            'Name, Telegram ID, or @username',
          ),
          lookup,
          'search',
          '',
        ),
        tr('Найти', 'Search'),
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
            '<div class="bar"><div class="person">' +
              avatar(p) +
              '<strong>' +
              e(p.name || p.uid) +
              '</strong></div>' +
              b(tr('Открыть', 'Open'), 'user', p.id) +
              '</div><small>' +
              p.uid +
              ' · ' +
              tr(roles[p.role]) +
              ' · ' +
              (p.banned ? tr('Заблокирован', 'Blocked') : statuses[p.status]) +
              ' · ' +
              (p.last
                ? time(p.last)
                : tr('Нет активности', 'No recent activity')) +
              '</small>' +
              reviewShortcut(p),
          ),
        )
        .join('')
  if (section === 'Тарифы') {
    const z = A.settings
    body = panel(
      form(
        'settings',
        pair(
          inp(
            'base',
            tr('Мужчины · 30 дней, $', 'Men · 30 days, $'),
            z.base,
            'number',
          ),
          inp(
            'premium',
            tr('Premium отдельно, $', 'Premium, separate, $'),
            z.premium,
            'number',
          ),
        ) +
          inp(
            'discount',
            tr('Общая скидка, %', 'Global discount, %'),
            z.discount,
            'number',
          ) +
          ['w', 'm', 'plus']
            .map(
              (k, i) =>
                '<h3>' +
                [tr('Женщины', 'Women'), tr('Мужчины', 'Men'), 'Premium'][i] +
                '</h3>' +
                limitFields(k, z[k]),
            )
            .join(''),
        tr('Сохранить настройки', 'Save settings'),
      ),
    )
  }
  if (section === 'Промокоды')
    body =
      b(tr('Создать промокод', 'Create promo code'), 'coupon', '', 'dark') +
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
              tr(' дн. · ', ' d · ') +
              c.used +
              '/' +
              c.max +
              tr(' · До ', ' · Up to ') +
              date(c.until) +
              '</small>' +
              b(
                c.enabled
                  ? tr('Отключить', 'Disable')
                  : tr('Включить', 'Enable'),
                'toggleCode',
                c.code,
              ),
          ),
        )
        .join('')
  if (section === 'Рассылки')
    body =
      b(tr('Создать рассылку', 'Create broadcast'), 'campaign', '', 'dark') +
      A.campaigns
        .map((c) =>
          panel(
            '<strong>' +
              (c.test ? tr('Тест', 'Test') : sexes[c.sex] || tr('Все', 'All')) +
              ' · ' +
              time(c.at) +
              '</strong><p>' +
              e(c.text) +
              tr('</p><small>Отправлено ', '</p><small>Sent ') +
              c.sent +
              tr(' из ', ' of ') +
              c.total +
              tr(' · Ошибок ', ' · Failed ') +
              c.failed +
              '</small>',
          ),
        )
        .join('')
  if (section === 'Финансы')
    body =
      stat([
        [tr('Всего USDT', 'Total USDT'), revenue(A.orders)],
        ...Object.keys(plans).map((k) => [
          plans[k],
          revenue(A.orders.filter((o) => o.plan === k)),
        ]),
      ]) +
      b(tr('Экспорт CSV для Excel', 'Export CSV for Excel'), 'export') +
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
              paymentLabel(o) +
              (o.code ? ' · ' + e(o.code) : '') +
              '</small><small>' +
              e(o.id) +
              '</small>' +
              (V.staffAccess && o.status === 'paid' && o.review === 'pending'
                ? b(
                    tr('Выдать доступ', 'Grant access'),
                    'confirmReviewPayment',
                    o.id,
                    'dark',
                  )
                : ''),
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
    '<div class="stack admin-page">' +
    adminHeading(A) +
    adminNav(tabs) +
    '<div class="stack admin-content">' +
    (body || empty(tr('Здесь пока пусто', 'Nothing here yet'))) +
    '</div></div>'
  )
}
function reviewShortcut(p) {
  if (!V.rights.review || p.status !== 'pending') return ''
  if (p.id === V.me.id)
    return (
      '<small>' +
      tr(
        'Вашу анкету проверяет другой модератор.',
        'Another moderator must review your profile.',
      ) +
      '</small>'
    )
  return b(
    ic('camera') + tr('Открыть видеокружок', 'Open verification video'),
    'verify',
    p.id,
    'dark',
  )
}
function userPanel(p) {
  const R = V.rights,
    id = p.id
  modal(
    e(p.name || p.uid),
    reviewShortcut(p) +
      '<small>Telegram ' +
      p.uid +
      (p.username ? ' · @' + e(p.username) : '') +
      (p.city ? ' · ' + locationText(p) : '') +
      tr('<br>Регистрация ', '<br>Registration ') +
      date(p.created) +
      tr(' · Активность ', ' · Activity ') +
      (p.last ? time(p.last) : '—') +
      tr('<br>Основной до ', '<br>Basic until ') +
      date(p.base) +
      tr(' · Premium до ', ' · Premium until ') +
      date(p.premium) +
      tr('<br>Объявления ', '<br>Listings ') +
      p.ads +
      tr(' · Диалоги ', ' · Chats ') +
      p.chats +
      tr(' · Жалобы ', ' · Reports ') +
      p.reports +
      '</small>' +
      form(
        'note',
        inp(
          'note',
          tr('Внутренняя заметка', 'Internal note'),
          p.note,
          'text',
          '',
        ),
        tr('Сохранить', 'Save'),
        id,
      ) +
      form(
        'direct',
        area(
          'text',
          tr('Личное сообщение через бота', 'Direct message via bot'),
        ),
        tr('Отправить', 'Send'),
        id,
      ) +
      (R.manage
        ? form(
            'grant',
            pair(
              sel('plan', tr('Тариф', 'Plan'), plans),
              inp('days', tr('Дней', 'Days'), 30, 'number'),
            ),
            tr('Продлить доступ', 'Extend access'),
            id,
          ) +
          form(
            'limits',
            limitFields(
              'l',
              p.limits || V.admin.settings[p.sex] || V.admin.settings.w,
            ),
            tr('Сохранить личные лимиты', 'Save custom limits'),
            id,
          ) +
          b(
            tr('Вернуть общие лимиты', 'Restore default limits'),
            'resetLimits',
            id,
          ) +
          wrap(
            b(
              tr('Повторная проверка', 'Request another review'),
              'recheck',
              id,
            ) +
              b(
                p.banned
                  ? tr('Разблокировать', 'Unblock')
                  : tr('Заморозить', 'Suspend'),
                'ban',
                id,
              ) +
              b(tr('Удалить', 'Delete'), 'erase', id, 'danger'),
          )
        : '') +
      (R.team && p.role !== 'owner'
        ? form(
            'role',
            sel(
              'role',
              tr('Роль', 'Role'),
              Object.fromEntries(
                Object.entries(roles)
                  .filter(([k]) => k !== 'owner')
                  .map(([k, label]) => [k, tr(label)]),
              ),
              p.role,
            ),
            tr('Назначить', 'Assign'),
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
const allSex = {
  get ''() {
    return tr('Все', 'All')
  },
  get m() {
    return tr('Мужчины', 'Men')
  },
  get w() {
    return tr('Женщины', 'Women')
  },
}
function campaign() {
  modal(
    tr('Рассылка через бота', 'Bot broadcast'),
    form(
      'campaign',
      tr(
        '<small>Только подписавшиеся через /news. Для теста включите /on.</small>',
        '<small>For users who opted in with /news. Enable /on to test.</small>',
      ) +
        sel('sex', tr('Получатели', 'Recipients'), allSex) +
        sel('segment', tr('Группа', 'Segment'), {
          '': tr('Все', 'All'),
          plus: 'Premium',
          free: tr('Без подписки', 'No subscription'),
          ending: tr('Истекает за 3 дня', 'Expires within 3 days'),
        }) +
        geo({}, true) +
        inp(
          'inactive',
          tr('Не заходили, дней', 'Days inactive'),
          0,
          'number',
          'min="0"',
        ) +
        area('text', tr('Текст', 'Text')) +
        sel('type', tr('Медиа', 'Media'), {
          photo: tr('Фото', 'Photo'),
          video: tr('Видео', 'Video'),
          gif: 'GIF',
        }) +
        inp(
          'media',
          tr('HTTPS-ссылка на медиа', 'HTTPS media URL'),
          '',
          'url',
          '',
        ) +
        inp('link', tr('Ссылка кнопки', 'Button link'), '', 'url', '') +
        inp(
          'label',
          tr('Текст кнопки', 'Button label'),
          '',
          'text',
          'maxlength="40"',
        ) +
        inp(
          'at',
          tr('Отложить до · местное время', 'Schedule for · local time'),
          '',
          'datetime-local',
          '',
        ) +
        b(tr('Отправить тест себе', 'Send test to myself'), 'testCampaign'),
      tr('Предпросмотр', 'Preview'),
    ),
  )
}
let pendingCampaign, quote
async function click(k, id, el) {
  const u = V.me,
    A = V.admin,
    a = ad(id)
  if (k === 'close') return close()
  if (k === 'toggleFeedDemo' && V.staffAccess && !demo && page === 'feed') {
    const shown =
      staffFeedMode === 'demo' ||
      (staffFeedMode === null && !V.ads.some((ad) => ad.owner !== V.me.id))
    staffFeedMode = shown ? 'live' : 'demo'
    filter = {}
    goal = ''
    return render()
  }
  if (k === 'togglePreviewDemo' && V.staffAccess && page === 'staffPreview') {
    staffPreviewDemo = !staffPreviewDemo
    staffPreviewCategory = ''
    return staffPreviewDemo ? render() : loadStaffPreview(staffPreviewSex)
  }
  if (
    k === 'staffDemoListing' &&
    V.staffAccess &&
    !demo &&
    ['feed', 'staffPreview'].includes(page)
  ) {
    const sample = demoCards(
      page === 'staffPreview' ? staffPreviewSex : V.me.sex,
    ).find((item) => item.id === id)
    if (!sample) return
    return modal(
      e(sample.title),
      '<small>' +
        tr('Демо · вымышленное объявление', 'Demo · fictional listing') +
        '</small>' +
        author(sample.author) +
        '<p>' +
        e(sample.body) +
        '</p>' +
        price(sample),
    )
  }
  if (k === 'openStaffPreview')
    return loadStaffPreview(V.me.sex === 'w' ? 'w' : 'm')
  if (k === 'staffPreviewView') return loadStaffPreview(id)
  if (
    k === 'staffPreviewCategory' &&
    page === 'staffPreview' &&
    V.staffAccess
  ) {
    if (id && !formats.includes(id)) return
    staffPreviewCategory = id
    return render()
  }
  if (k === 'staffAvatar' && page === 'staffPreview' && V.staffAccess)
    return openAvatar(staffPreviewSex)
  if (k === 'editAvatar') return openAvatar()
  if (
    k === 'avatarGroup' &&
    (id === 'looks' ||
      avatarGroupsFor(avatarEditorPerson().sex).some(
        ({ id: key }) => key === id,
      ))
  ) {
    avatarGroup = id
    drawAvatarEditor({ resetScroll: true })
    $('#avatarEditor [data-act="avatarGroup"][aria-pressed="true"]')?.focus({
      preventScroll: true,
    })
    return
  }
  if (k === 'avatarLook') {
    const look = portraitLooks(avatarEditorPerson().sex)[Number(id)]
    if (!look) return
    setPortrait(look.recipe)
    drawAvatarEditor()
    $('#avatarEditor [data-act="avatarLook"][aria-pressed="true"]')?.focus({
      preventScroll: true,
    })
    return
  }
  if (k === 'avatarUndo' && avatarHistory.length) {
    avatarDraft = avatarHistory.pop()
    drawAvatarEditor()
    $('#avatarEditor [data-act="avatarUndo"]')?.focus({ preventScroll: true })
    return
  }
  if (k === 'avatarChoice') {
    const [key, index] = id.split(':')
    const { sex } = avatarEditorPerson()
    const field = avatarGroupsFor(sex)
      .flatMap((group) => group.fields)
      .find((field) => field.key === key)
    if (!field?.options[Number(index)] || field.options[Number(index)].legacy)
      return
    const next = avatarRecipe({ ...avatarDraft, [key]: Number(index) }, sex)
    if (!next) return
    setPortrait(next)
    drawAvatarEditor()
    $('#avatarEditor [data-id="' + key + ':' + Number(index) + '"]')?.focus({
      preventScroll: true,
    })
    return
  }
  if (k === 'avatarRandom') {
    setPortrait(randomAvatar(avatarDraft, avatarEditorPerson()))
    drawAvatarEditor()
    $('#avatarEditor [data-act="avatarRandom"]')?.focus({ preventScroll: true })
    return
  }
  if (k === 'avatarReset') {
    setPortrait({ ...avatarBefore })
    drawAvatarEditor()
    $('#avatarEditor [data-act="avatarReset"]')?.focus({ preventScroll: true })
    return
  }
  if (k === 'avatarSave') {
    if (staffAvatarTarget) {
      if (V.staffAccess && page === 'staffPreview')
        staffAvatarDrafts[staffAvatarTarget] = { ...avatarDraft }
      staffAvatarTarget = null
      close()
      render()
      return toast(
        tr('Аватар применён только в тесте', 'Avatar applied in preview only'),
      )
    }
    await sync({ op: 'saveAvatar', avatar: avatarDraft })
    close()
    toast(tr('Аватар сохранён', 'Avatar saved'))
    return
  }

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
  if (k === 'settingsMenu')
    return modal(tr('Настройки', 'Settings'), settings(u))
  if (k === 'menu')
    return modal(
      'YouChoose',
      (showcase
        ? '<small>' +
          tr(
            'Это вымышленный аккаунт. Изменения не сохраняются после закрытия.',
            'This is a fictional account. Changes reset on close.',
          ) +
          '</small>'
        : '') +
        b(tr('Мой профиль', 'My profile'), 'go', 'me') +
        (V.staffAccess && !demo
          ? b(tr('Предпросмотр лент', 'Feed preview'), 'openStaffPreview')
          : '') +
        (u.role !== 'user'
          ? b(tr('Панель управления', 'Admin panel'), 'go', 'admin')
          : '') +
        (demo && !showcase
          ? tr(
              '<small>Демо с вымышленными данными. Изменения сбрасываются при обновлении. Платежи и рассылки имитируются.</small><a href="/">Войти как мужчина</a><a href="/?woman">Войти как женщина</a><a href="/?admin">Панель владельца</a>',
              '<small>Demo with fictional data. Changes reset on reload. Payments and broadcasts are simulated.</small><a href="/">Sign in as a man</a><a href="/?woman">Sign in as a woman</a><a href="/?admin">Owner panel</a>',
            ) +
            b(tr('Пройти регистрацию', 'Try registration'), 'register') +
            b(
              tr(
                'Проверить заявки в этом демо',
                'Review requests in this demo',
              ),
              'ownerDemo',
            ) +
            (S.users.some((p) => p.uid === '777')
              ? b(
                  tr('Вернуться к тестовой анкете', 'Return to test profile'),
                  'returnDemo',
                )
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
  if (k === 'verification') return V.staffAccess ? edit() : verification()
  if (k === 'record')
    return showcase
      ? toast(
          tr(
            'В демо камера не используется',
            'The camera is disabled in this demo',
          ),
        )
      : record()
  if (k === 'mockVideo' && demo) {
    challenge = { task: tr('Тестовая запись', 'Test recording') }
    clip = 'demo'
    $('#submitProfile').disabled = false
    $('#camera').textContent = tr(
      'Тестовая запись готова',
      'Test recording ready',
    )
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
      tr('Фильтры', 'Filters'),
      form(
        'filters',
        geo(filter, true) +
          pair(
            inp(
              'min',
              tr('Возраст от', 'Minimum age'),
              filter.min,
              'number',
              'min="18"',
            ),
            inp('max', tr('До', 'Up to'), filter.max, 'number', 'min="18"'),
          ) +
          sel(
            'currency',
            tr('Валюта', 'Currency'),
            { '': tr('Любая', 'Any'), ...currencies },
            filter.currency,
          ) +
          pair(
            inp(
              'low',
              tr('Бюджет от', 'Minimum budget'),
              filter.low,
              'number',
              'min="0"',
            ),
            inp('high', tr('До', 'Up to'), filter.high, 'number', 'min="0"'),
          ) +
          sel(
            'days',
            tr('Опубликовано', 'Published'),
            {
              '': tr('За всё время', 'Any time'),
              1: tr('За сутки', 'Last 24 hours'),
              7: tr('За неделю', 'Last week'),
              30: tr('За месяц', 'Last month'),
            },
            filter.days || '',
          ) +
          tick('online', tr('Только онлайн', 'Online only'), filter.online),
        tr('Применить', 'Apply'),
      ) + b(tr('Сбросить', 'Reset'), 'reset'),
    )
  if (k === 'post')
    return V.staffAccess && !V.staffProfileReady ? edit() : post(a)
  if (k === 'ad' || k === 'person') {
    await sync({ op: 'view', id })
    return modal(
      k === 'ad' ? e(a.title) : tr('Профиль', 'Profile'),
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
              .map((g) => tag(tr(g), g === formats[0] ? 'single' : 'regular'))
              .join('') +
            '</div>' +
            price(a) +
            b(tr('Профиль автора', 'Author’s profile'), 'person', id)
          : '<p>' +
            e(a.author.bio) +
            tr('</p><small>На платформе с ', '</p><small>Member since ') +
            date(a.author.created) +
            '</small>') +
        respond(a) +
        wrap(
          b(tr('Пожаловаться', 'Report'), 'report', id) +
            b(tr('Заблокировать', 'Block'), 'block', id, 'danger'),
        ),
    )
  }
  if (k === 'reply')
    return modal(
      tr('Отклик на объявление', 'Reply to listing'),
      '<strong>' +
        e(a.title) +
        tr(
          '</strong><small>Отклик откроет чат. Следующее сообщение можно отправить после ответа автора.</small>',
          '</strong><small>Your reply opens a chat. You can send another message after the author replies.</small>',
        ) +
        form(
          k,
          area('text', tr('Первое сообщение', 'First message'), '', 2000),
          tr('Отправить отклик', 'Send reply'),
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
      tr('Жалоба', 'Report'),
      form(
        k,
        area('reason', tr('Что произошло?', 'What happened?'), '', 400),
        tr('Отправить модератору', 'Send to moderator'),
        id,
      ),
    )
  if (k === 'billing') return billing()
  if (k === 'refreshBill') {
    await sync({ op: 'checkPayment' })
    return billing()
  }
  if (k === 'confirmReviewPayment')
    return modal(
      tr('Выдать доступ?', 'Grant access?'),
      '<p>' +
        tr(
          'Подписка начнётся после подтверждения.',
          'The subscription starts after confirmation.',
        ) +
        '</p>' +
        b(
          tr('Подтвердить выдачу', 'Confirm access'),
          'reviewPayment',
          id,
          'dark',
        ),
    )
  if (k === 'reviewPayment') {
    await sync({ op: 'reviewPayment', id })
    close()
    return toast(tr('Доступ выдан', 'Access granted'))
  }
  if (k === 'pay') {
    await sync(quote)
    return billing()
  }
  if (k === 'section') {
    if (!sections().includes(id)) return
    const inNav = !!el?.closest('.admin-nav')
    section = id
    render()
    if (inNav)
      (
        $('.admin-nav > .admin-nav-grid .admin-tab-active') ||
        $('.admin-more summary')
      )?.focus({ preventScroll: true })
    return
  }
  if (k === 'period') {
    period = +id
    return render()
  }
  if (k === 'analytics')
    return modal(
      tr('Фильтр статистики', 'Analytics filters'),
      form(
        k,
        sel('sex', tr('Пол', 'Gender'), allSex, adminFilter.sex) +
          geo(adminFilter, true),
        tr('Применить', 'Apply'),
      ),
    )
  if (k === 'user') return userPanel(A.users.find((p) => p.id === id))
  if (k === 'resetLimits') {
    await sync({ op: 'limits', id, limits: null })
    return close()
  }
  if (k === 'verify' || k === 'rejectVerification') {
    const p = A.profiles.find((item) => item.id === id)
    check(
      p,
      tr(
        'Заявка уже обработана. Обновите список.',
        'This request has already been processed. Refresh the list.',
      ),
    )
    const revision =
      '<input type="hidden" name="revision" value="' + e(p.revision) + '">'
    if (k === 'rejectVerification')
      return modal(
        tr('Отклонить верификацию', 'Reject verification'),
        form(
          'verify',
          revision +
            '<input type="hidden" name="accept" value="no">' +
            sel('template', tr('Причина', 'Reason'), {
              '': tr('Свой комментарий', 'Custom comment'),
              'Видео нужно записать заново': tr(
                'Видео нужно записать заново',
                'Please record a new video',
              ),
              'Не видно лица': tr('Не видно лица', 'Face not visible'),
              'Задание не выполнено': tr(
                'Задание не выполнено',
                'Prompt was not followed',
              ),
            }) +
            inp(
              'reason',
              tr('Комментарий', 'Comment'),
              '',
              'text',
              'maxlength="250"',
            ),
          tr('Отклонить и отправить причину', 'Reject and send reason'),
          id,
        ),
      )
    const fromPanel = D.contains(el)
    el.setAttribute('aria-busy', 'true')
    let v
    try {
      v = demo ? { demo: true } : await request({ op: 'video', id })
    } finally {
      el.removeAttribute('aria-busy')
    }
    if (fromPanel && !el.isConnected) return

    return modal(
      tr('Видеоверификация', 'Video verification'),
      author(p, false) +
        '<div class="state">' +
        ic('camera') +
        '<span>' +
        tr('Задание · ', 'Prompt · ') +
        e(tr(p.task)) +
        '</span></div>' +
        (v.video
          ? tr(
              '<video class="review-video" playsinline controls controlslist="nodownload" preload="metadata" aria-label="Видеокружок участника" src="',
              '<video class="review-video" playsinline controls controlslist="nodownload" preload="metadata" aria-label="Member’s verification video" src="',
            ) +
            e(v.video) +
            '"></video>'
          : v.demo
            ? tr(
                '<small>Демо: реального видео нет.</small>',
                '<small>Demo: no real video is available.</small>',
              )
            : tr(
                '<small>Видео не сохранилось. Отклоните заявку с причиной «Видео нужно записать заново».</small>',
                '<small>The video was not saved. Reject the request and ask the member to record a new one.</small>',
              )) +
        '<div class="review-actions stack">' +
        (v.video || v.demo
          ? form(
              'verify',
              revision + '<input type="hidden" name="accept" value="yes">',
              tr('Подтвердить верификацию', 'Approve verification'),
              id,
            )
          : '') +
        b(tr('Отклонить…', 'Reject…'), 'rejectVerification', id, 'outline') +
        '</div>',
    )
  }
  if (k === 'moderate') {
    const p = a
    return modal(
      tr('Решение модератора', 'Moderator decision'),
      form(
        k,
        '<input type="hidden" name="revision" value="' +
          p.revision +
          '">' +
          sel('accept', tr('Решение', 'Decision'), {
            no: tr('Отклонить', 'Reject'),
            yes: tr('Одобрить', 'Approve'),
          }) +
          sel('template', tr('Шаблон отказа', 'Rejection template'), {
            '': tr('Свой вариант', 'Custom reason'),
            'Не видно лица': tr('Не видно лица', 'Face not visible'),
            'Задание не выполнено': tr(
              'Задание не выполнено',
              'Prompt was not followed',
            ),
            'Исправьте описание': tr(
              'Исправьте описание',
              'Update the description',
            ),
          }) +
          inp(
            'reason',
            tr('Комментарий при отказе', 'Rejection comment'),
            '',
            'text',
            'maxlength="250"',
          ),
        tr('Подтвердить', 'Confirm'),
        id,
      ),
    )
  }
  if (k === 'coupon')
    return modal(
      tr('Промокод', 'Promo code'),
      form(
        k,
        inp('code', tr('Код', 'Code')) +
          pair(
            inp('percent', tr('Скидка, %', 'Discount, %'), 0, 'number'),
            inp('fixed', tr('Скидка, $', 'Discount, $'), 0, 'number'),
          ) +
          pair(
            inp('days', tr('Бонусные дни', 'Bonus days'), 0, 'number'),
            inp(
              'duration',
              tr('Срок кода, дней', 'Code validity, days'),
              30,
              'number',
            ),
          ) +
          inp('max', tr('Активаций', 'Uses'), 100, 'number') +
          sel('sex', tr('Пол', 'Gender'), allSex) +
          sel('plan', tr('Тариф', 'Plan'), {
            '': tr('Любой', 'Any'),
            ...plans,
          }) +
          inp(
            'uid',
            tr('Персональный Telegram ID', 'Specific Telegram ID'),
            '',
            'text',
            '',
          ) +
          tick(
            'newOnly',
            tr(
              'Только первые 7 дней после регистрации',
              'Only during the first 7 days after signup',
            ),
          ),
        tr('Создать', 'Create'),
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
    return toast(
      demo
        ? tr('Тестовая имитация', 'Test simulation')
        : tr('Проверьте историю отправок', 'Check the delivery history'),
    )
  }
  if (k === 'deliver') {
    check(pendingCampaign)
    const x = pendingCampaign
    pendingCampaign = null
    await sync(x)
    close()
    return toast(
      demo
        ? tr('Демо без отправки', 'Demo only; nothing sent')
        : tr('Рассылка поставлена в очередь', 'Broadcast queued'),
    )
  }
  if (k === 'export') {
    const rows = [
      [
        tr('Дата', 'Date'),
        'Telegram ID',
        tr('Тариф', 'Plan'),
        'USDT',
        tr('Статус', 'Status'),
        tr('Код', 'Code'),
      ],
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
        ? tr(
            'Удалить профиль и переписку без возможности восстановления?',
            'Permanently delete your profile and messages?',
          )
        : tr('Подтвердить действие?', 'Confirm this action?'),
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
    const z = V.billing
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
    if (!demo && !z.paymentReady && amount)
      return modal(
        tr('Оплата недоступна', 'Payments unavailable'),
        '<p>' +
          tr(
            'Приём платежей пока не подключён.',
            'Payments are not set up yet.',
          ) +
          '</p>',
      )
    return modal(
      tr('Подтверждение', 'Confirmation'),
      plans[id] +
        ' · ' +
        days +
        tr(' дней · ', ' days · ') +
        money(amount) +
        ' USDT' +
        (demo
          ? tr(
              '<small>Демонстрация без списания</small>',
              '<small>Demo; no charge</small>',
            )
          : '') +
        b(
          amount
            ? tr('Получить счёт', 'Get invoice')
            : tr('Отправить заявку', 'Request access'),
          'pay',
          '',
          'dark',
        ),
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
      tr('Проверка рассылки', 'Review broadcast'),
      '<strong>' +
        allSex[x.sex] +
        tr(' · Получателей сейчас ', ' · Current recipients ') +
        count +
        '</strong><small>' +
        time(x.at) +
        '</small><p>' +
        e(x.text) +
        '</p>' +
        e(x.media) +
        ' ' +
        e(x.link) +
        b(
          tr('Подтвердить рассылку', 'Confirm broadcast'),
          'deliver',
          '',
          'dark',
        ),
    )
  }
  if (op === 'saveStaffProfile') {
    await sync({ ...x, adult: !!x.adult })
    if (f.isConnected) close()
    return
  }
  if (op === 'saveDraft') {
    await sync({ ...x, adult: !!x.adult })
    if (f.isConnected) verification()
    return
  }
  if (op === 'profile') {
    check(clip && challenge, tr('Запишите видео', 'Record a video'))
    setUploadBusy(f, true)
    const status = f.querySelector('#profile-upload-status')
    status.textContent = tr(
      'Отправляем кружок. Не закрывайте приложение…',
      'Uploading your video. Keep the app open…',
    )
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
            tr('Кружок не отправлен. ', 'Video not sent. ') +
            (err instanceof TypeError
              ? tr(
                  'Проверьте интернет и нажмите «Отправить» ещё раз.',
                  'Check your connection and tap Submit again.',
                )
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
    toast(
      tr(
        'Кружок получен. Анкета на проверке.',
        'Video received. Your profile is under review.',
      ),
    )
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
    check(
      x.accept || x.reason,
      tr('Укажите причину отказа', 'Enter a reason for rejection'),
    )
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
        ? tr('Верификация подтверждена', 'Verification approved')
        : tr('Заявка отклонена', 'Request rejected')
      : ['profile', 'post'].includes(op)
        ? tr('Отправлено на проверку', 'Submitted for review')
        : tr('Сохранено', 'Saved'),
  )
}
document.addEventListener('keydown', (ev) => {
  const menu = H.querySelector('.language-picker[open]')
  if (!menu || ev.key !== 'Escape') return
  menu.open = false
  menu.querySelector('summary').focus()
  ev.preventDefault()
})
document.addEventListener('click', async (ev) => {
  const menu = H.querySelector('.language-picker[open]')
  if (menu && !menu.contains(ev.target)) menu.open = false
  const el = ev.target.closest('[data-act]')
  if (!el) return
  if (el.dataset.act === 'checkChannel') {
    el.disabled = true
    el.setAttribute('aria-busy', 'true')
    try {
      await sync()
    } catch (err) {
      if (err.channel === 'required')
        toast(tr('Подписка пока не найдена', 'Membership not found yet'))
      else if (!err.shown)
        toast(
          tr(
            'Не удалось проверить подписку. Повторите попытку.',
            'Unable to check membership. Try again.',
          ),
        )
    } finally {
      el.disabled = false
      el.removeAttribute('aria-busy')
    }
    return
  }
  if (el.dataset.act === 'language') {
    const next = el.dataset.id
    if (!['ru', 'en'].includes(next)) return
    if (menu) menu.open = false
    if (language === next) {
      H.querySelector('.language-picker summary')?.focus()
      return
    }
    language = next
    try {
      localStorage.setItem(languageKey, next)
    } catch {}
    applyLanguage()
    if (V) render()
    else if (signedOutView) signedOutView()
    else signedOutHeader()
    H.querySelector('.language-picker summary')?.focus()
    return
  }
  el.disabled = true
  try {
    await click(el.dataset.act, el.dataset.id, el)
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
signedOutHeader()
sync()
  .then(() => {
    if (showcase && params.has('avatar')) openAvatar()
  })
  .catch((err) => {
    if (!err.shown) {
      if ($('.splash'))
        M.innerHTML =
          empty(
            tr(
              'Не удалось загрузить YouChoose. Проверьте подключение.',
              'Could not load YouChoose. Check your connection.',
            ),
          ) + tr('<a href="">Повторить</a>', '<a href="">Try again</a>')
      else toast(err.message)
    }
  })
if (!demo)
  setInterval(async () => {
    if (
      document.hidden ||
      sending ||
      !V ||
      H.querySelector('.language-picker[open]') ||
      M.querySelector('.admin-more[open]') ||
      page === 'staffPreview' ||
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
