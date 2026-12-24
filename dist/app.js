import { placeMatches } from './places.js'
import { createTimeline } from './timeline.js'
import { guideSteps } from './guide.js'
import { createChats } from './chat.js'
import {
  landing,
  homeScreenHelp,
  telegramForm,
  browserForm,
  privacyText,
  reviewDialog,
} from './browser.js'
import { setupPlaces } from './suggest.js'
import { makeShowcase, makeChatShowcase } from './showcase.js'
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
  interests,
  questions,
  botName as defaultBotName,
  channel,
  channelUrl,
  searchAds,
  matchMember,
  paymentLink,
  miniInitData,
  person,
  run,
  snapshot,
  formats,
  categories,
  categoryName,
  descriptionLimit,
  roles,
  day,
  order,
  settle,
  check,
  previewStaffFeed,
  reviewChat,
  applicantLink,
  uniquePartnerOffers,
  partnerOfferDescription,
} from './core.js'
const mode = document.documentElement.dataset.mode,
  botName = document.documentElement.dataset.bot || defaultBotName,
  demo = mode === 'demo',
  web = mode !== 'mini',
  tg = window.Telegram?.WebApp,
  $ = (q) => document.querySelector(q),
  D = $('dialog'),
  M = $('main'),
  H = $('header')
let shellTheme
function syncShell(theme) {
  if (shellTheme === theme) return
  shellTheme = theme
  document.documentElement.dataset.shell = theme
  const background = theme === 'light' ? '#f5f5f5' : '#101012'
  const bottom = theme === 'member' ? '#19191c' : background
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', background)
  if (mode !== 'mini' || !tg) return
  if (tg.isVersionAtLeast?.('6.9')) tg.setHeaderColor?.('#101012')
  if (tg.isVersionAtLeast?.('6.1')) tg.setBackgroundColor?.(background)
  if (tg.isVersionAtLeast?.('7.10')) tg.setBottomBarColor?.(bottom)
}
syncShell('entry')
tg?.ready()
tg?.expand()

const languageKey = 'youchoose.language'
let language = 'ru'
try {
  if (localStorage.getItem(languageKey) === 'en') language = 'en'
} catch {}
const labelsEN = new Map(
  Object.entries({
    Объявления: 'Listings',
    'Серьёзные отношения': 'Serious relationships',
    Путешествия: 'Travel',
    Другое: 'Other',
    'Знакомства и отношения': 'Dating and relationships',
    'Совместные путешествия': 'Travel together',
    'Отдых и досуг': 'Leisure and activities',
    Общение: 'Conversation',
    'Проверьте @username. Можно указать до 50 имён.':
      'Check the usernames. Enter up to 50 names.',
    'Для назначения роли участник должен привязать Telegram.':
      'The member must link Telegram before you can assign a team role.',
    Партнёры: 'Partners',
    Рассылки: 'Broadcasts',
    Обзор: 'Overview',
    Проверки: 'Reviews',
    'Подтвердите получение оплаты.': 'Confirm receipt of payment.',
    'Выберите срок подписки.': 'Choose a subscription period.',
    Жалобы: 'Reports',
    Участники: 'Members',
    Тарифы: 'Plans',
    'Промокод недоступен': 'This promo code is unavailable',
    'Промокод уже использован': 'This promo code has already been used',
    'У вас уже есть активный доступ': 'You already have active access',
    'Введите этот промокод на странице оплаты': 'Enter this promo code on the payment page',
    Промокоды: 'Promo codes',
    Финансы: 'Finances',
    Журнал: 'Audit log',
    Активность: 'Activity',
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
    'Предложение с таким названием или описанием уже есть.':
      'An offer with this title or description already exists.',
    'В описании укажите детали, не повторяйте название.':
      'Add details instead of repeating the offer title.',
    'Неверный логин или пароль': 'Incorrect email, username or password',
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
  document.title = tr('You Found · Объявления', 'You Found · Listings')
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
  queueMicrotask(refreshGuide)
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
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM16 16l6 6',
  read: 'm2 12 4 4L16 6m-6 8 2 2L22 6',
  reply: 'M9 5 2 12l7 7v-4c7-1 10 1 13 5 0-8-4-12-13-12Z',
  flag: 'M5 22V3m0 1c6-4 9 4 16 0v10c-7 4-10-4-16 0',
  copy: 'M8 8h13v13H8zM4 16H3V3h13v1',
  send: 'M12 20V4m-7 7 7-7 7 7',
  flight:
    'M2 6.5 4 5l9 3 5-5c3-2.5 5 .3 3 3L16 11l3 9-1.6 1.5-5-7.5-5.3 4.5.2 3L6 22l-1.5-3L2 17.8l1-1.4 2.8.2 4.4-5.1Z',
  glass: 'M3 4h18l-9 10ZM12 14v7M8 21h8M7 8h10',
  talk: 'M16 11a7 6 0 1 1-14 0 7 6 0 1 1 14 0M5 16l-2 2 5-1m6-10c5 0 8 3 8 7 0 1.6-.6 3-1.7 4.2L22 21l-5-1.6a8 8 0 0 1-8-2.4',
  dots: 'M4 12h.1M12 12h.1M20 12h.1',
  invisible:
    'M3 3l18 18M6 6.5Q3 8.5 1.5 12q4 7 10.5 7 2.1 0 4.5-.9M9 5.4A10 10 0 0 1 12 5Q19 5 22.5 12q-1 2-3.1 4M9.5 9.5a3.5 3.5 0 0 0 5 5M12 8.5a3.5 3.5 0 0 1 3.5 3.5',
  target:
    'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 12h4M19 12h4M12 1v4M12 19v4',
  home: 'M3 10 11 3a1.5 1.5 0 0 1 2 0l8 7v9a2 2 0 0 1-2 2h-4v-6a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v6H5a2 2 0 0 1-2-2Z',
  document:
    'M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2ZM9 8h6M9 12h6M9 16h3',
  heart: 'M12 21 3.8 12.6C-1 7.4 5 0.6 10 5.2L12 7l2-1.8c5-4.6 11 2.2 6.2 7.4Z',
  bell: 'M9 5a3 3 0 0 1 6 0M3 18c4-5 0-14 9-14s5 9 9 14ZM10 21q2 2 4 0',
  create: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12h10M12 7v10',
  rating:
    'm12 2 3 6.1 6.7 1-4.9 4.7 1.2 6.7L12 17.4l-6 3.1 1.2-6.7-4.9-4.7 6.7-1Z',
  crown: 'M2 6l5.5 5L12 3l4.5 8L22 6l-2 13H4Z',
  next: 'm9 5 7 7-7 7',
  sort: 'M7 20V4L3 8M7 4l4 4m6-4v16l-4-4m4 4 4-4',
  female: 'M18 9a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 15v7m-3.5-3.5h7',
  male: 'M16 14a6 6 0 1 1-12 0 6 6 0 1 1 12 0M14 10l7-7h-6m6 0v6',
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
  partners:
    'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21a8 8 0 0 1 16 0M17 4a4 4 0 0 1 0 8M18 14q4 2 4 7',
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
const b = (label, action, id = '', cls = '', current = false) =>
    '<button type="button"' +
    (current ? ' aria-current="page"' : '') +
    ' class="' +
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
const logo = '<img class="logo" src="/youfound.svg" alt="You Found">'
function welcome(message, action, extra = '') {
  return `<div class="welcome"><div class="intro">
    <h1 class="welcome-logo">${logo}</h1><p>${message}</p></div>
    <div class="actions">${action}${extra}</div></div>`
}
const browserMode = web && !demo
const installedWeb = browserMode &&
  (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches)
if (installedWeb) document.documentElement.dataset.yfInstalled = 'true'
function showCampaign() {
  V = null
  signedOutView = showCampaign
  document.body.className = 'entry campaign'
  syncShell('entry')
  document.title = tr(
    'You Found · Знакомства по всему миру',
    'You Found · Dating worldwide',
  )
  const view = landing({
    tr,
    b,
    picker: languagePicker(),
    providers: document.documentElement.dataset.social,
  })
  H.innerHTML = view.header
  M.innerHTML = view.main
  if (params.get('auth_error') === '1') {
    params.delete('auth_error')
    history.replaceState(null, '', location.pathname)
    toast(
      tr(
        'Не удалось войти. Выберите другой способ или попробуйте ещё раз.',
        'Sign-in was cancelled or failed. Try again.',
      ),
    )
  }
}
function accountActions(u) {
  if (demo) return ''
  if (web) return b(tr('Выйти', 'Sign out'), 'logout', '', 'plain')
  if (u.role !== 'user') return ''
  return (
    (u.webAccess
      ? '<small>' +
        tr('Вход по паролю на сайте подключён', 'Website password enabled') +
        '</small>'
      : b(tr('Вход на сайте', 'Website login'), 'webSetup', '', 'outline')) +
    (!u.webAccess && u.status === 'new' && !u.sex
      ? b(
          tr('У меня есть профиль на сайте', 'Link website profile'),
          'webConnect',
          '',
          'plain',
        )
      : '')
  )
}
function firstScreen() {
  const create = tr('Создать объявление', 'Create listing')
  const actions = b(create, 'chooseSex') + accountActions(V.me)
  return `<div class="welcome first-screen">
    <div class="entry-intro">
      <h1 class="welcome-logo">${logo}</h1>
      <p>${tr('Биржа объявлений<br>для знакомств', 'Personal listings<br>for dating')}</p>
    </div>
    <svg class="entry-wave" aria-hidden="true" viewBox="0 0 420 150" preserveAspectRatio="none">
      <defs>
        <linearGradient id="mist" x1="0" x2="0" y1="0" y2="1">
          <stop stop-color="#292929"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="edge">
          <stop stop-color="#777"/><stop offset=".35" stop-color="#444"/>
          <stop offset="1" stop-color="#141414"/>
        </linearGradient>
        <radialGradient id="silk" cx=".1" cy=".03" r=".93">
          <stop stop-color="#424242"/><stop offset="1" stop-color="#030303"/>
        </radialGradient>
      </defs>
      <path d="M0 102 Q84 37 164 62 C268 97 310 0 420 6 V150 H0Z" fill="url(#mist)"/>
      <path d="M0 70 Q73 4 175 59 T420 86 V150 H0Z" fill="url(#silk)"/>
      <path d="M0 70 Q73 4 175 59 T420 86" stroke="url(#edge)" stroke-width="1.25" fill="none"/>
    </svg>
    <div class="actions">${actions}</div></div>`
}
function chooseSex() {
  const choice = (sex, title) =>
    b(
      '<span>' + title + '</span>' + ic('arrow'),
      'chooseEntry',
      sex,
      'entry-choice',
    )
  modal(
    tr('Регистрация', 'Registration'),
    '<p>' +
      tr('Укажите свой пол', 'Select your gender') +
      '</p>' +
      choice('m', tr('Я мужчина', 'I’m a man')) +
      choice('w', tr('Я женщина', 'I’m a woman')) +
      '<small>' +
      tr(
        'Выбирая вариант, вы подтверждаете, что вам исполнилось 18 лет.',
        'By choosing an option, you confirm that you are at least 18 years old.',
      ) +
      '</small>',
  )
}
function privacy() {
  const fee = '<p>' + tr(
    'После верификации выберите подписку за $' + money(V.womenPrice) + ' на 30 дней или введите промокод. Автосписаний нет.',
    'After verification, subscribe for $' + money(V.womenPrice) + ' for 30 days or enter a promo code. No auto-renewal.',
  ) + '</p>'
  if (browserMode)
    return modal(
      tr('Верификация', 'Verification'),
      '<p>' +
        tr(
          'Выберите фото для анкеты и запишите видео по заданию прямо здесь. Это займёт 5 секунд.',
          'Select your profile picture and record a five-second video here following the prompt.',
        ) +
        '</p>' + fee +
        '<details class="privacy"><summary>' +
        tr('Условия конфиденциальности', 'Privacy terms') +
        '</summary><p>' +
        privacyText(tr) +
        '</p></details>' +
        form(
          'privacy',
          tick(
            'consent',
            tr(
              'Мне исполнилось 18 лет. Согласна на проверку фото и видео и показ аватара участникам.',
              'I am 18 or older and consent to photo and video review and to sharing my avatar with members.',
            ),
            false,
            '1',
            'required',
          ),
          tr('Продолжить', 'Continue'),
        ) +
        (!V.entryStep
          ? b(ic('back') + tr('Назад', 'Back'), 'chooseSex', '', 'outline')
          : ''),
    )

  modal(
    tr('Верификация', 'Verification'),
    '<p>' +
      tr(
        'В чате с ботом отправьте фото и запишите кружок на 5 секунд по заданию.',
        'Send a photo and record a 5-second video note following the bot’s instructions.',
      ) +
      '</p>' + fee +
      '<details class="privacy"><summary>' +
      tr('Условия конфиденциальности', 'Privacy terms') +
      '</summary><p>' +
      tr(
        'You Found связывает фото и видео с вашим Telegram ID для ручной проверки. Фото станет аватаром и будет видно другим участникам после завершения регистрации.',
        'You Found links your photo and video to your Telegram ID for manual review. Your photo becomes your avatar and is visible to members after registration.',
      ) +
      '</p><p>' +
      tr(
        'Кружок доступен только команде проверки. После решения запись удаляется из базы You Found. Сообщения в Telegram можно удалить отдельно в чате с ботом.',
        'Only the review team can see the video. It is deleted from the You Found database after a decision. You can delete Telegram messages separately in the bot chat.',
      ) +
      '</p></details>' +
      form(
        'privacy',
        tick(
          'consent',
          tr(
            'Мне исполнилось 18 лет. Принимаю условия конфиденциальности. Согласна на проверку фото и видео, а также на показ аватара участникам.',
            'I’m 18 or older. I accept the privacy terms and agree to photo and video review and to sharing my avatar with members.',
          ),
          false,
          '1',
          'required',
        ),
        tr('Продолжить', 'Continue'),
      ) +
      (!V.entryStep
        ? b(ic('back') + tr('Назад', 'Back'), 'chooseSex', '', 'outline')
        : ''),
  )
}
function entryProgress(u) {
  const step = V.entryStep
  let body
  if (step === 'payment') body = managerCard(u)
  else if (step === 'media') body = verification()
  else if (step === 'pending')
    body = panel(
      '<h2>' +
        tr('Идёт проверка', 'Under review') +
        '</h2><p>' +
        tr(
          'Модератор проверит фото и видео. После одобрения оплатите подписку или введите промокод, затем заполните анкету.',
          'A moderator will review your photo and video. After approval, subscribe or enter a promo code, then complete your profile.',
        ) +
        '</p>' +
        b(tr('Обновить статус', 'Refresh status'), 'refresh', '', 'dark'),
    )
  else if (step === 'consent')
    body = panel(
      '<h2>' +
        tr('Повторная проверка', 'Try again') +
        '</h2><p>' +
        e(tr(u.reason || '')) +
        '</p>' +
        b(tr('Пройти верификацию', 'Verify again'), 'privacy', '', 'dark'),
    )
  else
    body = panel(
      '<h2>' +
        (u.sex === 'w'
          ? tr('Верификация пройдена, подписка активна', 'Verified and subscribed')
          : tr('Подписка активна', 'Subscription active')) +
        '</h2><p>' +
        tr(
          'Заполните анкету и ответьте на несколько вопросов. Затем откроется форма объявления.',
          'Complete your profile and answer a few questions to create your listing.',
        ) +
        '</p>' +
        b(
          tr('Заполнить анкету', 'Complete profile') + ic('arrow'),
          'profile',
          '',
          'dark',
        ),
    )
  return (
    '<div class="entry-progress stack">' +
    body +
    accountActions(u) +
    (u.status === 'new' &&
    !u.revision &&
    ((!u.accessRequestedAt && !u.managerRequest) || u.autoAccessRequested === true) &&
    !u.managerReply &&
    !u.base &&
    !u.photo
      ? b(
          ic('back') + tr('Изменить пол', 'Change gender'),
          'changeEntry',
          '',
          'plain',
        )
      : '') +
    '</div>'
  )
}
let avatarDraft, avatarBefore, avatarGroup, staffAvatarTarget
let avatarHistory = []
let portraitId = 0,
  portraitScope
// Gradient IDs are unique across the header, screen, and open dialog.
const portrait = (recipe, sex) =>
  avatarArt(
    recipe,
    tr('Аватар', 'Avatar'),
    sex,
    portraitScope ? portraitScope.name + ++portraitScope.count : ++portraitId,
  )
function withPortraitScope(name, draw) {
  const previous = portraitScope
  portraitScope = { name, count: 0 }
  try {
    return draw()
  } finally {
    portraitScope = previous
  }
}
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
  if (p?.photo)
    return (
      '<img class="avatar real-photo" alt="" data-photo="' +
      e(p.photo) +
      '"' +
      (photos.has(p.photo) ? ' src="' + photos.get(p.photo) + '"' : '') +
      '>'
    )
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
if (showcase && params.has('phone'))
  document.documentElement.dataset.preview = 'phone'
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
  notice,
  lookup = '',
  period = 30,
  adminFilter = {},
  sending = false
function seed() {
  if (showcase && params.has('entry')) {
    S = fresh()
    U = person(S, '777')
    return
  }
  if (showcase && (params.has('requests') || params.has('activity'))) {
    S = fresh()
    U = Object.assign(person(S, '100'), { role: 'admin' })
    Object.assign(person(S, '501'), {
      name: 'Максим', username: 'demo_max', sex: 'm', status: 'approved', managerRequest: Date.now(),
    })
    Object.assign(person(S, 'web-sample'), {
      name: 'Мария', sex: 'w', status: 'approved', photo: 'demo', browserRequest: true, managerRequest: Date.now(),
    })
    Object.assign(person(S, '502'), {
      name: 'Ева', sex: 'w', age: 26, city: 'Казань', country: 'Россия',
      status: 'pending', revision: 'sample', task: 'Демонстрационная заявка',
    })
    page = 'admin'
    section = params.has('activity') ? 'Активность' : 'Проверки'
    return
  }
  if (showcase) {
    const { state, viewer } = makeShowcase(params.has('woman') ? 'w' : 'm')
    S = state
    U = viewer
    if (params.has('chats') || params.has('reviewChat')) {
      const review = params.has('reviewChat')
      U = makeChatShowcase(S, U, review)
      page = review ? 'admin' : 'chats'
      if (review) section = 'Жалобы'
    }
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
      illustratedDemo: true,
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
    illustratedDemo: true,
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
let stopReview
window.addEventListener('pagehide', () => {
  if (stopReview || D.classList.contains('dm-room')) close()
})
function close() {
  stopReview?.()
  stopReview = null
  D.classList.remove('browser-dialog')

  chats.stop()
  document.body.append($('output'))
  D.close()
  D.classList.remove('avatar-dialog')
  D.innerHTML = ''
  queueMicrotask(refreshGuide)
}
D.oncancel = (ev) => {
  ev.preventDefault()
  close()
}
function modal(title, body, variant = '') {
  close()
  D.classList.toggle('browser-dialog', variant === 'browser-dialog')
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
  queueMicrotask(refreshGuide)
  D.scrollTop = 0
  queuePaymentArrival()
}
function channelScreen(state) {
  close()
  ++seq
  V = null
  signedOutView = () => {
    document.body.className = 'entry'
    syncShell('entry')
    signedOutHeader()
    M.innerHTML = welcome(
      state === 'required'
        ? tr(
            'Подпишитесь на <strong>' +
              channel +
              '</strong><br>и вернитесь сюда для проверки.',
            'Join <strong>' +
              channel +
              '</strong><br>then come back to confirm.',
          )
        : tr(
            'Сейчас не удалось проверить подписку. Попробуйте ещё раз чуть позже.',
            'We could not check your membership. Please try again shortly.',
          ),
      '<a href="' +
        channelUrl +
        '" target="_blank" rel="noopener" id="channelLink">' +
        ic('plane') +
        tr('Подписаться на канал', 'Join channel') +
        '</a>' +
        b(
          ic('check') + tr('Проверить подписку', 'Check membership'),
          'checkChannel',
          '',
          'channel-check',
        ),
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
    if (x.op === 'reviewChat') return reviewChat(S, U, x)
    if (x.op === 'previewStaffFeed')
      return { ads: previewStaffFeed(S, U, x.sex) }
    if (x.op === 'uploadPhoto') {
      U.photo = crypto.randomUUID()
      photos.set(U.photo, x.image)
      return snapshot(S, U, web)
    }
    if (x.op === 'removePhoto') {
      delete U.photo
      return snapshot(S, U, web)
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
  if (!web && !r.ok && v.credentialError === true) throw Error(tr(v.error))
  if (r.status === 401) {
    close()
    signedOutView = web
      ? showCampaign
      : () => {
          document.body.className = 'entry'
          syncShell('entry')
          signedOutHeader()
          M.innerHTML = welcome(
            e(
              tr(v.error) ||
                tr(
                  'Откройте приложение через бота.',
                  'Open the app from the bot.',
                ),
            ),
            telegramLink(
              'https://t.me/' + botName,
              tr('Открыть бота', 'Open bot'),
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
  if (!r.ok) throw Object.assign(Error(tr(v.error)), { status: r.status })
  return v
}
let seq = 0,
  pendingSyncs = 0
async function sync(x = { op: 'read' }) {
  const n = ++seq
  pendingSyncs++
  try {
    const v = await request(x)
    if (v.deleted || x.op === 'logout') {
      location.replace(web ? '/' : '/mini')
      return false
    }
    if (n !== seq) return false
    if (V && V.me.id !== v.me.id) chats.reset()
    V = v
    signedOutView = null
    render()
    return true
  } finally {
    pendingSyncs--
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
    (p.name
      ? e(p.name) + ', ' + e(p.age)
      : tr('Заявка №', 'Request #') + e(p.id?.slice(0, 6))) +
    (p.profileVerified !== true ||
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
    (p.city ? '<small>' + ic('pin') + ' ' + locationText(p) + '</small>' : '') +
    '</div></div>'
  )
}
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
const existing = (adId) =>
  V.threads.find((t) => t.ad === adId && t.from === V.me.id)
const respond = (a) => {
  const chat = existing(a.id)
  return chat
    ? b(tr('Открыть чат', 'Open chat'), 'chat', chat.id, 'dark')
    : b(tr('Откликнуться ', 'Reply ') + ic('arrow'), 'reply', a.id, 'dark')
}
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
      ? b(byline, 'staffDemoListing', a.id, 'plain')
      : preview
        ? byline
        : b(byline, 'person', a.id, 'plain')) +
    '</div>' +
    '<div class="formats">' +
    (premium
      ? '<span class="tag listing-premium">' + ic('sparkle') + 'Premium</span>'
      : '') +
    a.goals
      .map((g) =>
        tag(categoryLabel(g), g === formats[0] ? 'single' : 'regular'),
      )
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
    '</small></article>'
  )
}
const localDemoFeeds = new Map()
let staffFeedMode = null
let staffPreviewDemo = false
function demoSession(sex) {
  const view = sex === 'w' ? 'w' : 'm'
  if (!localDemoFeeds.has(view)) localDemoFeeds.set(view, makeShowcase(view))
  return localDemoFeeds.get(view)
}
function demoCards(sex) {
  const { state, viewer } = demoSession(sex)
  return snapshot(state, viewer, false).ads
}
function staffDemoVisible() {
  if (!V?.staffAccess || demo) return false
  if (page === 'staffPreview') return staffPreviewDemo
  return (
    page === 'feed' &&
    (staffFeedMode === 'demo' ||
      (staffFeedMode === null && !V.ads.some((ad) => ad.owner !== V.me.id)))
  )
}
const staffDemoSex = () =>
  page === 'staffPreview' ? staffPreviewSex : V.me.sex
const staffDemoThread = ({ state, viewer }, id) =>
  state.threads.find((t) => t.ad === id && t.from === viewer.id)
function staffDemoContext(id) {
  if (!staffDemoVisible()) return
  const sex = staffDemoSex()
  const session = demoSession(sex)
  const ad = demoCards(sex).find((item) => item.id === id)
  if (ad) return { ...session, ad, chat: staffDemoThread(session, id) }
}
function staffDemoAction(a, cls = 'dark') {
  const chat = staffDemoThread(demoSession(staffDemoSex()), a.id)
  return b(
    chat
      ? tr('Открыть чат', 'Open chat')
      : tr('Откликнуться', 'Reply') + ' ' + ic('arrow'),
    chat ? 'staffDemoChat' : 'staffDemoReply',
    a.id,
    cls,
  )
}
const staffDemoNote = () =>
  '<small>' +
  tr(
    'Тестовый режим. Сообщения не отправляются реальным пользователям.',
    'Test mode. Messages are not sent to real users.',
  ) +
  '</small>'
function openStaffDemoChat(id) {
  const context = staffDemoContext(id)
  if (!context?.chat) return
  const { chat, viewer, ad } = context
  const answered = chat.messages.some((m) => m.from === chat.to)
  modal(
    tr('Тестовый чат', 'Test chat'),
    staffDemoNote() +
      '<strong>' +
      e(ad.title) +
      '</strong>' +
      '<div class="history">' +
      chat.messages
        .map(
          (m) =>
            '<div class="bubble' +
            (m.from === viewer.id ? ' mine' : '') +
            '">' +
            e(m.text) +
            '</div>',
        )
        .join('') +
      '</div>' +
      (answered
        ? form(
            'staffDemoSend',
            area('text', tr('Сообщение', 'Message'), '', 2000),
            tr('Отправить', 'Send'),
            id,
          )
        : '<small>' +
          tr(
            'Отклик принят. Следующее сообщение доступно после ответа автора.',
            'Reply accepted. You can send another message after the author replies.',
          ) +
          '</small>' +
          b(tr('Имитировать ответ', 'Simulate reply'), 'staffDemoAnswer', id)),
  )
  const history = D.querySelector('.history')
  history.scrollTop = history.scrollHeight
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
          category ? categoryLabel(category) : tr('Все', 'All'),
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

const star = '<span class="star" aria-hidden="true">★</span>'
const scoreText = (p) =>
  p.rating
    ? star +
      ' ' +
      p.rating.score.toFixed(1) +
      ' · ' +
      p.rating.count +
      ' ' +
      tr(
        { one: 'оценка', few: 'оценки' }[
          new Intl.PluralRules('ru').select(p.rating.count)
        ] || 'оценок',
        'ratings',
      )
    : tr('Пока нет рейтинга', 'No rating yet')
const crown =
  '<svg aria-hidden="true" viewBox="0 0 56 48"><defs><linearGradient id="yg" x1="0" x2=".4" y1="0" y2="1"><stop stop-color="#fff5a9"/><stop offset=".56" stop-color="#ffdc60"/><stop offset="1" stop-color="#efa520"/></linearGradient></defs><path d="M2 12Q2 10 4 11L17 21L27 3Q28 1 29 3L39 21L52 11Q54 10 54 12L49 42Q49 44 47 44H9Q7 44 7 42Z" fill="url(#yg)"/><path d="M2 11L17 21L28 2L39 21L54 11L36 39L21 42Z" fill="#fff9ba" opacity=".19"/></svg>'
function managerBanner() {
  return b(
    '<span class="sponsor">' +
      tr('Реклама', 'Ad') +
      '</span>' +
      crown +
      '<span class="pitch"><strong>' +
      tr('Персональный менеджер', 'Personal matchmaker') +
      '</strong><span>' +
      tr('Индивидуальный подбор партнёра', 'A personal search for a partner') +
      '</span><span class="more">' +
      tr('от $2 000 · Условия', 'from $2,000 · Details') +
      '</span></span>' +
      ic('next'),
    'conciergeTerms',
    '',
    'match-banner',
  )
}
function managerTerms() {
  const draft = tr(
    'Здравствуйте! Хочу купить услугу «Персональный менеджер» в You Found. Пришлите, пожалуйста, стоимость, сроки и условия подбора.',
    'Hello! I’d like to buy the personal matchmaking service on You Found. Please send me the price, timeline and terms.',
  )
  const action = telegramLink(
    'https://t.me/' + V.conciergeContact + '?text=' + encodeURIComponent(draft),
    tr('Купить', 'Buy'),
  )
  modal(
    tr('Персональный менеджер', 'Personal matchmaker'),
    '<div class="service-terms"><h3>' +
      tr('Как проходит подбор', 'How it works') +
      '</h3><p>' +
      tr(
        'Вы рассказываете менеджеру о себе, городе и пожеланиях к знакомству. Менеджер уточняет критерии, подбирает анкеты и обсуждает с вами подходящие варианты.',
        'Tell your manager about yourself, your city and who you would like to meet. They refine your preferences and discuss potential matches with you.',
      ) +
      '</p><h3>' +
      tr('Знакомство', 'Introductions') +
      '</h3><p>' +
      tr(
        'Менеджер поможет начать общение при взаимном интересе. Решение о встрече остаётся за вами. Подбор не гарантирует встречу или отношения.',
        'The manager helps you connect when interest is mutual. Meeting is up to you. No meeting or relationship is guaranteed.',
      ) +
      '</p><h3>' +
      tr('Стоимость и сроки', 'Price and timing') +
      '</h3><p>' +
      tr(
        'От $2 000 за подбор. Услуга оплачивается отдельно от подписки. Поддержка уточнит итоговую стоимость и сроки. До оплаты согласуйте количество предложений и условия возврата.',
        'From $2,000, separate from your subscription. Support will confirm the final price and timing. Agree on the number of suggestions and refund terms before paying.',
      ) +
      '</p></div>' +
      action +
      '<small>' +
      tr(
        'Откроется чат с поддержкой в Telegram. Отправьте готовое сообщение, чтобы уточнить условия. Деньги не списываются.',
        'Send the draft to support in Telegram for details. You will not be charged.',
      ) +
      '</small>',
  )
}
function subscriptionPage() {
  const u = V.me
  const line = (name, value) =>
    '<div class="bar"><span>' +
    name +
    '</span><strong>' +
    value +
    '</strong></div>'
  const plan = (until) =>
    until > Date.now()
      ? tr('До ', 'Until ') + date(until)
      : until
        ? tr('Истекла ', 'Expired ') + date(until)
        : tr('Не подключена', 'Inactive')
  const slots = uniquePartnerOffers(V.partners.filter((p) => p.onSubscription))
  return (
    '<div class="narrow stack">' +
    profileBack() +
    '<h1>' +
    tr('Подписка', 'Subscription') +
    '</h1>' +
    panel(
      line(
        tr('Основной доступ', 'Basic access'),
        V.staffAccess
          ? tr('Служебный', 'Staff')
          : plan(u.base),
      ) +
        line('Premium', plan(u.premium)) +
        b(tr('Мой профиль', 'My profile'), 'go', 'me'),
    ) +
    (!V.staffAccess && V.access ? managerCard(u) : '') +
    panel(
      '<h2>' +
        tr('История платежей', 'Payment history') +
        '</h2>' +
        ((V.paymentHistory || [])
          .map((o) =>
            labeled(
              e(plans[o.plan] || o.plan) + ' · ' + date(o.created),
              e(paymentLabel(o)),
            ),
          )
          .join('') ||
          '<p>' + tr('Платежей пока нет.', 'No payments yet.') + '</p>'),
    ) +
    managerBanner() +
    slots.map(offer).join('') +
    b(tr('Все предложения партнёров', 'All partner offers'), 'goPartnerOffers', '', 'outline') +
    '</div>'
  )
}
function backHome() {
  return b(ic('back') + tr('Главная', 'Home'), 'go', 'feed', 'back-home')
}
function dashboard() {
  const u = V.me,
    n = V.threads.reduce((a, t) => a + unread(t), 0)
  const verified = u.profileVerified
  const until =
    u.premium > Date.now()
      ? u.premium
      : !V.staffAccess
        ? u.base
        : 0
  const plan =
    u.premium > Date.now()
      ? 'Premium'
      : V.staffAccess
        ? tr('Команда', 'Staff access')
        : tr('Подписка активна', 'Subscribed')
  const accountText = u.rating
    ? scoreText(u)
    : verified
      ? tr('Проверка пройдена', 'Verified')
      : e(u.name || tr('Профиль', 'Profile')) + (u.age ? ', ' + e(u.age) : '')
  return (
    '<aside class="hub"><h1>' +
    ic('home') +
    tr('Главная', 'Home') +
    '</h1><div class="identity">' +
    b(
      avatar(u) +
        '<span><strong>' +
        tr('Мой аккаунт', 'My account') +
        (verified ? ' <i class="verified">' + ic('check') + '</i>' : '') +
        '</strong><small>' +
        accountText +
        '</small></span>',
      'go',
      'me',
      'identity-user',
    ) +
    b(
      '<span><strong>' +
        ic('crown') +
        plan +
        '</strong><small>' +
        (until
          ? tr('До ', 'Until ') + date(until)
          : tr('Условия подписки', 'Subscription')) +
        '</small></span>' +
        ic('next'),
      'go',
      'membership',
      'identity-plan',
    ) +
    '</div><div class="shortcuts">' +
    b(
      ic('chat') +
        '<span><strong>' +
        tr('Сообщения', 'Messages') +
        '</strong><small>' +
        (n ? tr('Непрочитанные', 'Unread') : tr('Все чаты', 'All chats')) +
        '</small></span>' +
        (n ? '<i>' + n + '</i>' : '') +
        ic('next'),
      'go',
      'chats',
      'inbox-tile',
    ) +
    b(
      ic('document') +
        '<span><strong>' +
        tr('Мои объявления', 'My listings') +
        '</strong><small>' +
        tr('Активные · ', 'Active · ') +
        V.activeListings +
        '</small></span>' +
        ic('next'),
      'go',
      'mine',
      'listings-tile',
    ) +
    '</div>' +
    managerBanner() +
    '</aside>'
  )
}
function bookmark(a, wide = false) {
  const on = V.me.saved.includes(a.id)
  const label = on
    ? tr('Убрать из избранного', 'Remove from favorites')
    : tr('В избранное', 'Add to favorites')
  return (
    '<button type="button" class="bookmark ' +
    (wide ? 'wide' : '') +
    '" data-act="bookmark" data-id="' +
    e(a.id) +
    '" aria-label="' +
    label +
    '" aria-pressed="' +
    on +
    '">' +
    ic('heart') +
    (wide ? label : '') +
    '</button>'
  )
}
function listingCard(a, mock = false) {
  const premium = a.author.subscribedPremium
  return (
    '<article class="listing-row' +
    (premium ? ' featured' : '') +
    '">' +
    b(
      '<span class="sex-symbol">' +
        ic(a.author.sex === 'w' ? 'female' : 'male') +
        '</span><span class="ad-text"><strong>' +
        e(a.title) +
        '</strong><span>' +
        e(a.body) +
        '</span></span>' +
        '<span class="ad-meta"><span>' +
        ic('pin') +
        locationText(a) +
        '</span><span>' +
        ic('clock') +
        ago(a.bump) +
        '</span>' +
        (premium
          ? '<span class="premium-mini">' + ic('sparkle') + 'Premium</span>'
          : '') +
        '</span>',
      mock ? 'staffDemoListing' : 'ad',
      a.id,
      'row-open',
    ) +
    (mock ? '' : bookmark(a)) +
    '</article>'
  )
}
function favoritesPage() {
  const index = new Map(V.ads.map((a) => [a.id, a]))
  return (
    '<div class="narrow stack">' +
    backHome() +
    '<h1>' +
    tr('Избранное', 'Favorites') +
    '</h1><div class="listing-list">' +
    (V.me.saved.map((key) => listingCard(index.get(key))).join('') ||
      empty(
        tr(
          'Нажмите на сердце в объявлении, чтобы сохранить его здесь.',
          'Tap the heart on a listing to save it here.',
        ),
        'heart',
      ) + b(tr('К объявлениям', 'Browse listings'), 'go', 'feed', 'dark')) +
    '</div></div>'
  )
}
function alertsPanel() {
  const chats = V.threads
    .filter((t) => unread(t))
    .map((t) =>
      b(
        e(t.peer.name) + ' · ' + unread(t) + ic('next'),
        'chat',
        t.id,
        'alert-item',
      ),
    )
  const reviews = mine()
    .filter((a) => a.status === 'rejected' || a.status === 'pending')
    .map((a) =>
      b(
        e(a.title) + ' · ' + statuses[a.status] + ic('next'),
        'go',
        'mine',
        'alert-item',
      ),
    )
  modal(
    tr('Уведомления', 'Notifications'),
    ([...chats, ...reviews].join('') ||
      empty(tr('Новых уведомлений нет', 'All caught up'), 'bell')) +
      b(tr('Настройки уведомлений', 'Notification settings'), 'settingsMenu'),
  )
}
const sorts = () => ({
  '': tr('По активности объявлений', 'Recently bumped'),
  new: tr('Сначала новые', 'Newest first'),
  online: tr('Сначала онлайн', 'Online first'),
})
function searchTools() {
  const { country, city, sort, ...rest } = filter
  const place = [city, country].filter(Boolean).join(', ')
  const count = Object.values(rest).filter(Boolean).length + Number(!!goal)
  return (
    '<div class="board-filters">' +
    b(
      ic('pin') +
        '<span>' +
        e(place || tr('Весь мир', 'Worldwide')) +
        '</span>' +
        ic('chevron'),
      'geo',
      '',
      'geo-btn',
    ) +
    b(
      ic('filter') + tr('Фильтры', 'Filters') + (count ? ' · ' + count : ''),
      'filters',
    ) +
    b(
      ic('sort') + '<span class="sr">' + tr('Сортировка', 'Sort') + '</span>',
      'sort',
      '',
      sort ? 'sort-active' : '',
    ) +
    '</div>' +
    (place || count || sort
      ? '<div class="active-criteria">' +
        (goal ? '<span>' + categoryLabel(goal) + '</span>' : '') +
        (sort ? '<span>' + sorts()[sort] + '</span>' : '') +
        b(tr('Сбросить', 'Reset') + ic('x'), 'reset') +
        '</div>'
      : '')
  )
}

function listingGroups(ads, demoOverlay) {
  const { city, country, ...criteria } = filter
  const list = searchAds(ads, V.me.id, goal, criteria)
  const cards = (rows) => rows.map((a) => listingCard(a, demoOverlay)).join('')
  if (!list.length || (!city && !country)) return cards(list)

  const local = [], other = []
  for (const ad of list) {
    if (placeMatches(ad, filter)) local.push(ad)
    else other.push(ad)
  }
  const heading = [city, country].filter(Boolean).join(', ')
  const elsewhere = city
    ? tr('В других городах', 'Other cities')
    : tr('В других странах', 'Other countries')
  return (
    '<section class="listing-list"><h3>' + e(heading) + '</h3>' +
    (cards(local) || '<p>' + tr(
      'Здесь пока нет подходящих объявлений.',
      'No matching listings here yet.',
    ) + '</p>') +
    '</section>' +
    (other.length
      ? '<section class="listing-list"><h3>' + elsewhere + '</h3>' +
        cards(other) + '</section>'
      : '')
  )
}

function feed() {
  const staffHere = V.staffAccess && !demo && page === 'feed'
  const demoOverlay = staffDemoVisible()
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
  const groups = listingGroups(demoOverlay ? demoCards(V.me.sex) : V.ads, demoOverlay)
  return (
    '<div class="board">' +
    dashboard() +
    '<section class="market"><h2>' +
    tr('Биржа объявлений', 'Listings') +
    '</h2>' +
    searchTools() +
    (showcase
      ? '<div class="demo-strip"><span>' +
        tr('Демо · вымышленные анкеты', 'Demo · fictional profiles') +
        '</span><a href="' +
        ('/demo' +
          (params.has('phone')
            ? '?phone' + (params.has('woman') ? '' : '&woman')
            : params.has('woman')
              ? ''
              : '?woman')) +
        '">' +
        (params.has('woman')
          ? tr('Вид для мужчин', 'Men’s view')
          : tr('Вид для женщин', 'Women’s view')) +
        '</a></div>'
      : staffHere
        ? staffDemoBanner(demoOverlay, 'toggleFeedDemo')
        : '') +
    '<div class="listing-list">' +
    (groups ||
      (goal || Object.values(filter).some(Boolean)
        ? empty(
            tr(
              'По этим фильтрам ничего не нашлось',
              'No listings match these filters',
            ),
            'filter',
          ) + b(tr('Сбросить фильтры', 'Clear filters'), 'reset')
        : empty(
            tr(
              'Здесь пока нет объявлений. Создайте первое.',
              'No listings yet. Create the first one.',
            ),
            'feed',
          ) +
          b(tr('Создать объявление', 'Create listing'), 'post', '', 'dark'))) +
    '</div></section></div>'
  )
}
// Polls refresh data every five seconds. Do not detach existing DOM nodes
// when their markup has not changed (especially during iOS momentum scrolling).
const renderedMarkup = new WeakMap()
function updateMarkup(element, html) {
  const last = renderedMarkup.get(element)
  if (last?.html === html && last.first === element.firstChild) return false
  element.innerHTML = html
  renderedMarkup.set(element, { html, first: element.firstChild })
  return true
}
let renderedScreen
function render() {
  if (!V) return
  const u = V.me,
    n = V.threads.reduce((a, t) => a + unread(t), 0)
  const entry =
    !V.access &&
    !V.entryStep &&
    (page !== 'admin' || u.role === 'user') &&
    !u.name &&
    !u.draft &&
    u.status === 'new'
  const memberView =
    V.access && !['admin', 'staffPreview', 'subscribe'].includes(page)
  const miniLanding =
    mode === 'mini' && entry && !V.staffAccess
      ? landing({
          tr,
          b,
          picker: languagePicker(),
          providers: document.documentElement.dataset.social,
          mini: true,
          canConnect: !u.webAccess && !u.sex,
        })
      : null
  const screen = JSON.stringify([u.id, page, V.access, entry, V.entryStep])
  const scroller = document.scrollingElement
  const keepScroll = screen === renderedScreen
  const top = scroller?.scrollTop ?? 0
  renderedScreen = screen
  const bodyClass =
    (miniLanding
      ? 'entry campaign mini-campaign'
      : entry
        ? 'entry'
        : memberView
          ? 'member'
          : '') +
    (memberView && page === 'post'
      ? choosingCategory
        ? ' compose choose'
        : ' compose write'
      : '')
  if (document.body.className !== bodyClass) document.body.className = bodyClass
  syncShell(memberView ? 'member' : entry ? 'entry' : 'light')
  const header = miniLanding?.header ??
    withPortraitScope('header', () => renderHeader(u, n, entry, memberView))
  const main =
    miniLanding?.main ?? withPortraitScope('main', () => renderMain(u, entry))
  const headerChanged = updateMarkup(H, header)
  const focusedSearch = document.activeElement?.matches('.dm-find input')
    ? document.activeElement.selectionStart
    : null
  const mainChanged = updateMarkup(M, main)
  if (mainChanged && focusedSearch != null && !D.open) {
    const search = M.querySelector('.dm-find input')
    search?.focus({ preventScroll: true })
    search?.setSelectionRange(focusedSearch, focusedSearch)
  }
  if (keepScroll && scroller && (headerChanged || mainChanged)) {
    const target = Math.min(
      top,
      Math.max(0, scroller.scrollHeight - scroller.clientHeight),
    )
    if (scroller.scrollTop !== target) scroller.scrollTop = target
  }
  refreshGuide()
  queuePaymentArrival()
}
let guideCard, guideTarget, guideIndex = 0, guideAccount = '', guideMarkup = ''
const guideFinished = new Set()
const guidePreview = demo && params.has('tour')
const guideKey = (id) => 'youfound.guide.v1.' + id
function rememberedGuide(id) {
  if (guideFinished.has(id)) return true
  if (!demo) try {
    if (localStorage.getItem(guideKey(id)) === 'close') {
      guideFinished.add(id)
      return true
    }
  } catch {}
  return false
}
function positionGuide() {
  if (!guideCard?.isConnected) return
  const screen = window.visualViewport
  const left = screen?.offsetLeft || 0, top = screen?.offsetTop || 0
  const width = screen?.width || innerWidth, height = screen?.height || innerHeight
  const margin = 12
  const card = guideCard
  card.style.maxWidth = Math.max(0, width - margin * 2) + 'px'
  card.style.maxHeight = Math.max(0, height - 48) + 'px'
  const w = card.offsetWidth, h = card.offsetHeight
  const target = guideTarget?.getBoundingClientRect()
  const nav = H.querySelector('nav')?.getBoundingClientRect()
  const bottom = nav?.top > top + height / 2 ? Math.min(top + height - margin, nav.top - margin) : top + height - 26
  const visible = target && target.height < height * .7 &&
    target.top >= top && target.bottom <= top + height
  const idealX = visible ? target.left + (target.width - w) / 2 : left + (width - w) / 2
  let idealY = visible
    ? target.bottom + margin + h <= bottom ? target.bottom + margin : target.top - margin - h
    : bottom - h
  if (idealY < top + 24) idealY = bottom - h
  card.style.left = Math.max(left + margin, Math.min(idealX, left + width - w - margin)) + 'px'
  card.style.top = Math.max(top + 24, idealY) + 'px'
}
function removeGuide() {
  guideCard?.remove()
  guideTarget?.classList.remove('yf-guide-target')
  guideTarget = null
}
function refreshGuide() {
  if (!V || (demo && !guidePreview) || rememberedGuide(V.me.id)) {
    removeGuide()
    return
  }
  if (guideAccount !== V.me.id) {
    guideAccount = V.me.id
    guideIndex = 0
  }
  const steps = guideSteps({ view: V, dialog: D.open, preview: guidePreview })
    .filter(([selector]) => $(selector))
  if (!steps.length) {
    removeGuide()
    return
  }
  guideIndex = Math.min(guideIndex, steps.length - 1)
  const [selector, ru, en, infoRu, infoEn] = steps[guideIndex]
  const target = selector ? $(selector) : null
  if (target !== guideTarget) {
    guideTarget?.classList.remove('yf-guide-target')
    guideTarget = target
    target?.classList.add('yf-guide-target')
  }
  const finalStep = guideIndex === steps.length - 1
  const markup = '<div class="yf-guide-head"><span>' +
    (steps.length > 1 ? tr('Подсказка ', 'Tip ') + (guideIndex + 1) + ' / ' + steps.length : tr('Подсказка', 'Tip')) +
    '</span><button type="button" class="guide-x" data-guide="close" aria-label="' +
    tr('Закрыть подсказки', 'Close tips') + '">' + ic('x') + '</button></div>' +
    '<strong id="yf-guide-title">' + e(tr(ru, en)) + '</strong><p>' + e(tr(infoRu, infoEn)) + '</p>' +
    '<div class="yf-guide-actions"><button type="button" class="guide-skip" data-guide="close">' +
    tr('Пропустить', 'Skip') + '</button><button type="button" class="guide-next" data-guide="next">' +
    (finalStep ? tr('Понятно', 'Got it') : tr('Далее', 'Next')) + '</button></div>'
  if (!guideCard) {
    guideCard = document.createElement('aside')
    guideCard.className = 'yf-guide'
    guideCard.setAttribute('aria-labelledby', 'yf-guide-title')
    guideCard.setAttribute('aria-live', 'polite')
  }
  if (!guideCard.isConnected) document.body.append(guideCard)
  if (guideMarkup !== markup) {
    const focused = guideCard.contains(document.activeElement)
      ? document.activeElement.dataset.guide
      : null
    guideCard.innerHTML = markup
    guideMarkup = markup
    if (focused) guideCard.querySelector('.guide-next')?.focus({ preventScroll: true })
  }
  guideCard.onclick = (event) => {
    const action = event.target.closest('[data-guide]')?.dataset.guide
    if (action === 'close') finishGuide()
    if (action === 'next') {
      if (finalStep) finishGuide()
      else { guideIndex++; refreshGuide() }
    }
  }
  positionGuide()
}
function finishGuide() {
  const u = V?.me
  if (!u) return
  const target = guideTarget
  const focused = guideCard?.contains(document.activeElement)
  guideFinished.add(u.id)
  removeGuide()
  if (focused && target?.isConnected) target.focus({ preventScroll: true })
  if (!demo) {
    try { localStorage.setItem(guideKey(u.id), 'close') } catch {}
    request({ op: 'finishGuide' }).catch(() => {})
  }
}
window.addEventListener('resize', positionGuide)
window.addEventListener('scroll', positionGuide, { passive: true })
window.visualViewport?.addEventListener('resize', positionGuide)
window.visualViewport?.addEventListener('scroll', positionGuide)
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && guideCard?.isConnected) {
    event.preventDefault()
    finishGuide()
  }
}, true)
const visitedPaymentCards = new WeakSet()
const paymentArrivalInFlight = new Set()
function queuePaymentArrival() {
  const card = (D.open && D.querySelector('[data-payment-arrival]')) ||
    M.querySelector('[data-payment-arrival]')
  const personId = V?.me.id
  if (demo || document.hidden || !card || !personId ||
      visitedPaymentCards.has(card) || paymentArrivalInFlight.has(personId)) return
  visitedPaymentCards.add(card)
  paymentArrivalInFlight.add(personId)
  queueMicrotask(async () => {
    try {
      if (card.isConnected && !document.hidden && V?.me.id === personId)
        await sync({ op: 'paymentOpened' })
    } catch {
      // The manual submission button stays available if the automatic request fails.
    } finally {
      paymentArrivalInFlight.delete(personId)
    }
  })
}
document.addEventListener('visibilitychange', queuePaymentArrival)
function renderHeader(u, n, entry, memberView) {
  return (
    '<div>' +
    b(logo, 'go', 'feed', 'brand') +
    (V.access
      ? '<nav>' +
        [
          ['home', 'feed', tr('Главная', 'Home')],
          ['create', 'post', tr('Создать', 'Create')],
          ['heart', 'favorites', tr('Избранное', 'Favorites')],
          ['chat', 'chats', tr('Чаты', 'Chats')],
          ['me', 'me', tr('Профиль', 'Profile')],
        ]
          .map(([icon, dest, label]) => {
            const active =
              page === dest ||
              (dest === 'me' &&
                (page === 'partners' || profileMenu.some(([id]) => id === page)))
            return b(
              ic(page === 'post' && dest === 'post' ? 'add' : icon) +
                '<span>' +
                label +
                '</span>' +
                (dest === 'chats' && n
                  ? '<i class="nav-unread" aria-hidden="true">' +
                    (n > 99 ? '99+' : n) +
                    '</i><span class="sr">' +
                    tr('Непрочитанных сообщений: ', 'Unread messages: ') +
                    n +
                    '</span>'
                  : ''),
              dest === 'post' ? 'post' : 'go',
              dest,
              active ? 'on' : '',
              active,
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
    (memberView
      ? b(
          ic('bell') +
            '<span class="sr">' +
            tr('Уведомления', 'Notifications') +
            '</span>',
          'alerts',
          '',
          'bell' +
            (n || mine().some((a) => a.status === 'rejected') ? ' badge' : ''),
        )
      : entry && (!demo || showcase)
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
  )
}
function renderMain(u, entry) {
  let main
  if (V.entryStep && (page !== 'admin' || u.role === 'user')) {
    main = entryProgress(u)
  } else if (page === 'subscribe' && web && !demo) {
    main =
      '<div class="narrow stack"><h1>' +
      tr('Подписки', 'Subscriptions') +
      '</h1>' +
      billingView() +
      b(tr('В профиль', 'Back to profile'), 'go', 'me', 'outline') +
      '</div>'
  } else if (entry) {
    main = firstScreen()
  } else if (page === 'admin' && u.role !== 'user') {
    main = admin()
  } else if (page === 'staffPreview' && V.staffAccess) main = staffPreview()
  else if (page === 'me' || !V.access) main = profile()
  else if (page === 'post')
    main = choosingCategory ? chooseCategory() : listingForm()
  else if (page === 'membership') main = subscriptionPage()
  else if (profileMenu.some(([id]) => id === page) && page !== 'mine')
    main = profileContent(page)
  else if (page === 'favorites') main = favoritesPage()
  else if (page === 'mine')
    main =
      '<div class="narrow stack profile-center">' +
      profileBack() +
      myListings() +
      '</div>'
  else if (page === 'partners') main = partnersPage()
  else if (page === 'chats') main = chats.list()
  else main = feed()
  return main
}
const profileAvatarButton = () =>
  b(
    '<span class="profile-avatar-edit-icon">' +
      ic('edit') +
      '</span>' +
      '<span><strong>' +
      tr('Изменить аватар', 'Edit avatar') +
      '</strong><small>' +
      (V.me.sex === 'w' && !V.staffAccess
        ? browserMode
          ? tr('Обновить фото и пройти проверку', 'Update photo and verify')
          : tr('Сменить фото через бота', 'Change photo via bot')
        : tr(
            'Своя фотография или готовый образ',
            'Use your photo or design an avatar',
          )) +
      '</small></span><span class="profile-avatar-edit-arrow">' +
      ic('arrow') +
      '</span>',
    'avatarMenu',
    '',
    'profile-avatar-edit',
  )
let listingTab = 'active'
function myListings() {
  const L = V.limits
  const postings = mine()
  const tabs = [
    [
      'active',
      tr('Активные', 'Active'),
      (a) => a.status === 'approved' && a.until > Date.now(),
    ],
    ['review', tr('На модерации', 'In review'), (a) => a.status === 'pending'],
    [
      'archive',
      tr('Архив', 'Archive'),
      (a) =>
        a.status !== 'pending' &&
        (a.status !== 'approved' || a.until <= Date.now()),
    ],
  ]
  const visibleListings = postings.filter(
    tabs.find(([id]) => id === listingTab)[2],
  )
  return panel(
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
      '<div class="profile-tabs">' +
      tabs
        .map(([id, title, pick]) =>
          b(
            title + ' · ' + postings.filter(pick).length,
            'listingTab',
            id,
            id === listingTab ? 'selected' : '',
          ),
        )
        .join('') +
      '</div>' +
      (visibleListings.length
        ? ''
        : '<p>' +
          tr(
            'В этом разделе пока нет объявлений.',
            'No listings in this section yet.',
          ) +
          '</p>') +
      visibleListings
        .map(
          (a) =>
            '<div class="stack line"><h3>' +
            e(a.title) +
            '</h3><p>' +
            e(a.body) +
            '</p>' +
            listingDetails(a) +
            (a.hideFromDialogues
              ? '<small>' +
                ic('invisible') +
                ' ' +
                tr(
                  'Скрыто от собеседников',
                  'Hidden from conversation partners',
                ) +
                '</small>'
              : '') +
            (a.excluded?.length
              ? '<small>' +
                ic('invisible') +
                ' ' +
                tr('Скрыто от аккаунтов · ', 'Excluded accounts · ') +
                a.excluded.length +
                '</small>'
              : '') +
            '<small>' +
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
                  a.hidden ? tr('Показать', 'Show') : tr('Скрыть', 'Hide'),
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
}
const profileMenu = [
  ['account', 'me', 'Мой аккаунт', 'My account'],
  ['membership', 'crown', 'Подписка', 'Subscription'],
  ['services', 'sparkle', 'Услуги', 'Services'],
  ['mine', 'document', 'Мои объявления', 'My listings'],
  ['rating', 'rating', 'Мой рейтинг', 'My rating'],
  ['review', 'shield', 'Верификация', 'Verification'],
  ['preferences', 'filter', 'Настройки', 'Settings'],
  ['notifications', 'bell', 'Уведомления', 'Notifications'],
  ['privacy', 'invisible', 'Приватность', 'Privacy'],
  ['savedServices', 'heart', 'Избранные услуги', 'Favorite services'],
  ['support', 'chat', 'Помощь и поддержка', 'Help and support'],
  ['rules', 'document', 'Правила сервиса', 'Service rules'],
  ['about', 'globe', 'О приложении', 'About'],
]
const profileRow = (icon, label, action, id = '', detail = '') =>
  b(
    ic(icon) +
      '<span><strong>' +
      label +
      '</strong>' +
      (detail ? '<small>' + detail + '</small>' : '') +
      '</span>' +
      ic('next'),
    action,
    id,
    'profile-row',
  )
const profileBack = () =>
  b(ic('back') + tr('Профиль', 'Profile'), 'go', 'me', 'back-home')
const profileSection = (title, body) =>
  '<section class="narrow stack profile-center"><div class="profile-heading">' +
  profileBack() +
  '<h1>' +
  title +
  '</h1></div>' +
  body +
  '</section>'
const labeled = (label, value) =>
  '<div class="bar"><span>' +
  label +
  '</span><strong>' +
  value +
  '</strong></div>'
function supportLink(label, ru = '', en = '') {
  const draft = tr(ru, en)
  return telegramLink(
    'https://t.me/' +
      V.conciergeContact +
      (draft ? '?text=' + encodeURIComponent(draft) : ''),
    label,
  )
}
function profileContent(key) {
  const u = V.me
  const head = profileMenu.find((item) => item[0] === key)
  if (!head) return ''
  let body = ''
  if (key === 'account') {
    body = panel(
      author(u) +
        profileAvatarButton() +
        labeled(
          u.uid.startsWith('web-') ? 'ID You Found' : 'Telegram ID',
          e(u.uid),
        ) +
        b(tr('Скопировать ID', 'Copy ID'), 'copyAccountId') +
        labeled(tr('Имя или никнейм', 'Name or nickname'), e(u.name || '')) +
        labeled(
          tr('Пол', 'Gender'),
          u.sex === 'w'
            ? tr('Женский', 'Woman')
            : u.sex === 'm'
              ? tr('Мужской', 'Man')
              : '—',
        ) +
        (!web ? accountActions(u) : '') +
        b(tr('Изменить анкету', 'Edit profile'), 'profile', '', 'dark') +
        (web && !demo ? b(tr('Выйти', 'Sign out'), 'logout') : '') +
        (u.role === 'user'
          ? b(tr('Удалить аккаунт', 'Delete account'), 'delete', '', 'danger')
          : ''),
    )
  } else if (key === 'services') {
    body = servicesCatalog(u)
  } else if (key === 'savedServices') {
    body = u.savedMatchmaker
      ? conciergeService(u)
      : panel(
          empty(tr('Пока нет избранных услуг', 'No favorite services yet'), 'heart') +
            b(tr('Перейти к услугам', 'Browse services'), 'go', 'services', 'dark'),
        )
  } else if (key === 'rating') {
    const r = u.rating
    body =
      '<section class="panel rating-panel"><div class="rating-summary">' +
      '<span class="rating-emblem">' +
      ic('rating') +
      '</span><div>' +
      (r
        ? '<h2 class="rating-value">' +
          r.score.toFixed(1) +
          '<small>' +
          tr(' из 5', ' out of 5') +
          '</small></h2><p>' +
          r.count +
          ' ' +
          tr(
            { one: 'оценка', few: 'оценки' }[
              new Intl.PluralRules('ru').select(r.count)
            ] || 'оценок',
            r.count === 1 ? 'rating' : 'ratings',
          ) +
          '</p>'
        : '<h2>' +
          tr('Пока нет рейтинга', 'No rating yet') +
          '</h2><p>' +
          tr(
            'Появится после трёх оценок от разных участников.',
            'Your rating appears after three different members rate you.',
          ) +
          '</p>') +
      '</div></div>' +
      (r && V.ratingBreakdown
        ? '<div class="profile-score-bars">' +
          [5, 4, 3, 2, 1]
            .map((score) => {
              const count = V.ratingBreakdown[score] || 0
              return (
                '<div><span>' +
                score +
                ' ★</span><meter min="0" max="' +
                r.count +
                '" value="' +
                count +
                '" aria-label="' +
                score +
                '"></meter><span>' +
                Math.round((100 * count) / r.count) +
                '%</span></div>'
              )
            })
            .join('') +
          '</div>'
        : '') +
      '<div class="rating-note"><strong>' +
      tr('Кто может оценить?', 'Who can rate me?') +
      '</strong><p>' +
      tr(
        'Только собеседники, с которыми вы обменялись сообщениями.',
        'Only people you have exchanged at least one message each with.',
      ) +
      '</p></div></section>'
  } else if (key === 'review') {
    body = panel(
      '<div class="state">' +
        ic('shield') +
        '<strong>' +
        (V.staffAccess
          ? tr('Служебный доступ', 'Staff access')
          : u.profileVerified
            ? tr('Видеопроверка пройдена', 'Video review complete')
            : u.status === 'pending'
              ? tr('Анкета на проверке', 'Under review')
              : tr(
                  'Видеопроверка не подтверждена',
                  'No completed video review',
                )) +
        '</strong></div><p>' +
        tr(
          'Этот статус не подтверждает личность, возраст или номер телефона.',
          'This status does not verify identity, age or phone number.',
        ) +
        '</p>' +
        (!V.staffAccess && u.status === 'pending'
          ? b(tr('Обновить статус', 'Refresh status'), 'refresh')
          : ''),
    )
  } else if (key === 'preferences') {
    body = panel(
      labeled(
        tr('Язык', 'Language'),
        language === 'en' ? 'English' : 'Русский',
      ) +
        wrap(b('Русский', 'language', 'ru') + b('English', 'language', 'en')) +
        labeled(
          tr('Город в анкете', 'Profile city'),
          e([u.city, u.country].filter(Boolean).join(', ')) || '—',
        ) +
        b(tr('Изменить город в анкете', 'Edit profile city'), 'profile') +
        b(tr('Настроить фильтры ленты', 'Set feed filters'), 'profileFilters'),
    )
  } else if (key === 'notifications' && u.uid.startsWith('web-')) {
    body = panel(
      '<p>' +
        tr(
          'Отклики и переписка доступны в разделе «Сообщения». Чтобы получать уведомления от бота, откройте Mini App и выберите «У меня есть профиль на сайте» до заполнения анкеты.',
          'See replies under Messages. For Telegram notifications, choose Link website profile in the Mini App before creating a new profile.',
        ) +
        '</p>' +
        b(tr('Сообщения', 'Messages'), 'go', 'chats', 'dark'),
    )
  } else if (key === 'notifications') {
    body = panel(
      '<p>' +
        tr(
          'Уведомления приходят от бота в Telegram.',
          'Notifications come from the Telegram bot.',
        ) +
        '</p>' +
        [
          [
            'alerts',
            'Сообщения, отклики и статус объявлений',
            'Messages, replies, and listing updates',
          ],
          ['promo', 'Новости и акции', 'News and offers'],
        ]
          .map(([id, ru, en]) =>
            b(
              tr(ru, en) +
                ' · ' +
                (u[id] ? tr('Вкл.', 'On') : tr('Выкл.', 'Off')),
              'profileNotification',
              id,
            ),
          )
          .join(''),
    )
  } else if (key === 'privacy') {
    body = panel(
      '<h2>' +
        tr('Видимость объявлений', 'Listing visibility') +
        '</h2><p>' +
        tr(
          'Откройте объявление и включите «Скрыть от знакомых». Его не увидят люди, с которыми у вас уже есть чат; сам чат сохранится.',
          'Edit a listing and turn on “Hide from people I know”. People you already have a chat with will no longer see that listing; existing chats stay.',
        ) +
        '</p>' +
        b(tr('Мои объявления', 'My listings'), 'go', 'mine') +
        '<h2>' +
        tr('Чёрный список', 'Blocked users') +
        '</h2>' +
        (V.blocked.length
          ? V.blocked
              .map((p) =>
                b(
                  tr('Разблокировать · ', 'Unblock · ') + e(p.name),
                  'unblock',
                  p.id,
                ),
              )
              .join('')
          : '<p>' +
            tr('Нет заблокированных пользователей.', 'No blocked users.') +
            '</p>') +
        '<h2>' +
        tr('Кто может писать мне', 'Who can message me') +
        '</h2><p>' +
        tr(
          'Первое сообщение приходит как отклик на видимое объявление. До вашего ответа отправитель не может написать повторно.',
          'A first message is a reply to a visible listing. The sender cannot follow up until you reply.',
        ) +
        '</p>',
    )
  } else if (key === 'support') {
    body = panel(
      supportLink(tr('Написать в поддержку', 'Contact support')) +
        b(tr('Частые вопросы', 'Frequently asked questions'), 'profileFaq') +
        supportLink(
          tr('Предложить идею', 'Suggest an idea'),
          'Здравствуйте! Есть идея для You Found: ',
          'Hello! I have an idea for You Found: ',
        ) +
        supportLink(
          tr('Сообщить о проблеме', 'Report a problem'),
          'Здравствуйте! У меня проблема в You Found: ',
          'Hello! I have a problem with You Found: ',
        ),
    )
  } else if (key === 'rules') {
    body = panel(
      '<h2>' +
        tr('Объявления и общение', 'Listings and messaging') +
        '</h2><p>' +
        tr(
          'You Found предназначен для пользователей 18+. Новые и изменённые объявления отправляются на модерацию. Не публикуйте чужие личные данные. На объявления и сообщения можно пожаловаться.',
          'You Found is for adults 18+. New and edited listings are moderated. Do not publish other people’s personal information. You can report listings and messages.',
        ) +
        '</p><h2>' +
        tr('Приватность и данные', 'Privacy and data') +
        '</h2><p>' +
        tr(
          'Кружок для проверки доступен команде проверки, а не пользователям. Вопросы о данных и официальных условиях можно уточнить у поддержки.',
          'Verification videos are available to the review team, not other members. Contact support with data questions or for the official terms.',
        ) +
        '</p>' +
        supportLink(tr('Уточнить условия', 'Ask about the terms')),
    )
  } else if (key === 'about') {
    body = panel(
      logo +
        '<h2>You Found · 18+</h2><p>' +
        tr(
          'Знакомства, совместные планы и общение через объявления.',
          'Meet people, make plans, and talk through listings.',
        ) +
        '</p>' +
        b(tr('Что нового', 'What’s new'), 'profileNews') +
        supportLink(tr('Контакты', 'Contact')),
    )
  }
  return profileSection(tr(head[2], head[3]), body)
}
function profile() {
  const u = V.me
  if (V.access)
    return (
      '<div class="narrow stack profile-center"><h1>' +
      tr('Профиль', 'Profile') +
      '</h1>' +
      panel(
        (u.name ? author(u) + profileAvatarButton() : '') +
          (V.staffAccess
            ? b(tr('Панель управления', 'Admin panel'), 'go', 'admin')
            : ''),
      ) +
      [
        [0, 5, 'Аккаунт и активность', 'Account and activity'],
        [5, 10, 'Настройки и приватность', 'Preferences and privacy'],
        [10, 13, 'О сервисе', 'Help and information'],
      ]
        .map(
          ([start, end, ru, en]) =>
            '<section class="profile-group"><h2>' +
            tr(ru, en) +
            '</h2><div class="profile-menu">' +
            profileMenu
              .slice(start, end)
              .map(([id, icon, ru, en]) =>
                profileRow(icon, tr(ru, en), 'go', id),
              )
              .join('') +
            (start === 0
              ? profileRow(
                  'partners', tr('Пригласить друзей', 'Invite friends'),
                  'go', 'partners', tr('Реферальная программа', 'Referral program'),
                )
              : '') +
            (start === 10 && browserMode && !installedWeb
              ? profileRow('add', tr('На главный экран', 'Add to Home Screen'), 'webInstall')
              : '') +
            '</div></section>',
        )
        .join('') +
      '</div>'
    )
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
          (u.name || u.draft ? author(u.name ? u : u.draft) : '') +
            profileSteps(u) +
            (u.name && u.status !== 'pending' && !u.draft
              ? profileAvatarButton() +
                '<p>' +
                e(u.bio) +
                '</p>' +
                answersView(u)
              : '') +
            (u.status !== 'pending' || u.legacyPending
              ? b(
                  u.name || u.draft
                    ? tr('Изменить анкету', 'Edit profile')
                    : tr('Создать анкету', 'Create profile'),
                  'profile',
                  '',
                  u.draft || (u.status === 'approved' && !V.access) ? 'outline' : 'dark',
                )
              : '') +
            (u.status === 'approved' && !u.needsPhoto
              ? tr(
                  '<div class="membership"><div>Основной доступ<strong>',
                  '<div class="membership"><div>Basic access<strong>',
                ) +
                (u.base > Date.now()
                    ? date(u.base)
                    : tr('Не подключён', 'Not active')) +
                '</strong></div><div>' +
                ic('sparkle') +
                ' Premium<strong>' +
                (u.premium
                  ? date(u.premium)
                  : tr('Не подключён', 'Not active')) +
                '</strong></div></div>'
              : '') +
            (u.role !== 'user'
              ? b(tr('Панель управления', 'Admin panel'), 'go', 'admin')
              : ''),
        )) +
    (V.access
      ? panel(
          b(
            ic('document') + tr('Мои объявления', 'My listings'),
            'go',
            'mine',
          ) +
            b(ic('chat') + tr('Сообщения', 'Messages'), 'go', 'chats') +
            b(
              ic('crown') + tr('Подписка', 'Subscription'),
              'go',
              'membership',
            ) +
            b(ic('partners') + tr('Партнёры', 'Partners'), 'go', 'partners') +
            b(tr('Меню', 'Menu'), 'menu'),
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
    (!web && V.access ? accountActions(u) : '') +
    V.blocked
      .map((p) =>
        b(tr('Разблокировать · ', 'Unblock · ') + e(p.name), 'unblock', p.id),
      )
      .join('') +
    (web && !demo ? b(tr('Выйти', 'Sign out'), 'logout') : '') +
    (u.role === 'user'
      ? b(tr('Удалить аккаунт', 'Delete account'), 'delete', '', 'danger')
      : '') +
    (u.uid.startsWith('web-')
      ? ''
      : tr(
          '<small>Команды бота</small><div class="quotas"><div class="bar">Уведомления <strong>/on</strong></div><div class="bar">Рассылки <strong>/news</strong></div><div class="bar">Отключить всё <strong>/off</strong></div></div>',
          '<small>Bot commands</small><div class="quotas"><div class="bar">Notifications <strong>/on</strong></div><div class="bar">Broadcasts <strong>/news</strong></div><div class="bar">Turn everything off <strong>/off</strong></div></div>',
        )) +
    '<small>' +
    tr('Города · ', 'Cities · ') +
    '<a class="plain" target="_blank" rel="noopener noreferrer" href="https://www.geonames.org/">GeoNames</a> · <a class="plain" target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · ' +
    tr('выборка и локализация', 'adapted and localized') +
    '</small>'
  )
}
let locationIndex = 0
setupPlaces(() => language)
function geo(p = {}, optional = false) {
  const id = 'places-' + ++locationIndex
  const attributes =
    'autocomplete="off" spellcheck="false" maxlength="60" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="' +
    id +
    '" ' +
    (optional ? '' : 'required')
  return (
    '<div class="pair place-fields">' +
    inp('country', tr('Страна', 'Country'), p.country, 'text', attributes) +
    inp('city', tr('Город', 'City'), p.city, 'text', attributes) +
    '<div class="place-options" id="' +
    id +
    '" role="listbox" aria-label="' +
    tr('Подсказки', 'Suggestions') +
    '" hidden></div></div>'
  )
}
const templates = [
  [
    'heart',
    'Поиск партнёра для серьёзных отношений',
    'Find a partner for a serious relationship',
    'Расскажите, кого вы ищете и какой формат общения вам интересен…',
    'Who would you like to meet? What kind of relationship are you looking for?',
  ],
  [
    'flight',
    'Поиск попутчика для поездок по России и за границу',
    'Find a travel companion at home or abroad',
    'Куда и когда вы хотите поехать? Расскажите, с кем хотели бы путешествовать…',
    'Where and when would you like to go? Describe your ideal travel companion…',
  ],
  [
    'glass',
    'Для интересного и активного отдыха',
    'Spend time together and try something new',
    'Что хотите сделать вместе? Укажите место, день и время…',
    'What would you like to do together? Suggest a place, day and time…',
  ],
  [
    'talk',
    'Для регулярного общения и новых знакомств',
    'Meet new people and keep in touch',
    'Расскажите о своих увлечениях и темах, которые вам интересно обсуждать…',
    'Tell us about your interests and what you enjoy discussing…',
  ],
  [
    'dots',
    'Свой вариант объявления',
    'Write your own listing',
    'Опишите свою идею знакомства и кого вы хотите встретить…',
    'Describe your idea and who you would like to meet…',
  ],
]
const categoryLabel = (key) => tr(categoryName(key))
const categoryTemplate = (key) => templates[categories.indexOf(key)]
const publishLabel = () => tr('Сохранить', 'Save')
let listingDraft,
  choosingCategory = true
function post(a = {}) {
  close()
  if (
    a.id ||
    !listingDraft ||
    listingDraft.id ||
    listingDraft.owner !== V.me.id
  ) {
    const category =
      a.category ||
      a.goals?.find((g) => categories.includes(g)) ||
      (a.id ? categories[0] : '')
    listingDraft = {
      owner: V.me.id,
      id: a.id || '',
      category,
      title: a.title === categoryName(category) ? '' : a.title || '',
      body: a.body || '',
      limit: descriptionLimit(a),
      city: a.city || V.me.city || '',
      country: a.country || V.me.country || '',
      minAge: a.minAge || '',
      maxAge: a.maxAge || '',
      pace: a.pace || '',
      availability: a.availability || '',
      extra: (a.goals || []).filter((g) => g !== category),
      hideFromDialogues: a.hideFromDialogues === true,
      legacyExclusions: a.excluded?.length || 0,
      clearLegacyExclusions: false,
    }
    choosingCategory = !a.id
  }
  page = 'post'
  render()
  scrollTo(0, 0)
}
function chooseCategory() {
  return (
    '<section class="publish category-picker"><h1>' +
    tr('Создать объявление', 'Create listing') +
    '</h1><p>' +
    tr(
      'Выберите категорию вашего объявления',
      'Choose a category for your listing',
    ) +
    '</p><div class="category-list">' +
    categories
      .map((key) => {
        const [icon, ru, en] = categoryTemplate(key)
        return b(
          '<span class="category-icon">' +
            ic(icon) +
            '</span><span><strong>' +
            categoryLabel(key) +
            '</strong><small>' +
            tr(ru, en) +
            '</small></span>' +
            ic('next'),
          'selectCategory',
          key,
          'category-card',
        )
      })
      .join('') +
    '</div></section>'
  )
}
function partnerRange(d) {
  if (d.minAge && d.maxAge)
    return d.minAge === d.maxAge ? e(d.minAge) : e(d.minAge) + '–' + e(d.maxAge)
  if (d.minAge) return tr('От ', 'From ') + e(d.minAge)
  if (d.maxAge) return tr('До ', 'Up to ') + e(d.maxAge)
  return tr('Не важно', 'Any')
}
function listingDetails(a) {
  const values = [
    a.minAge || a.maxAge
      ? tr('Возраст партнёра · ', 'Partner age · ') + partnerRange(a)
      : '',
    a.pace ? e(tr(a.pace)) : '',
    a.availability ? e(tr(a.availability)) : '',
  ].filter(Boolean)
  return values.length ? '<small>' + values.join(' · ') + '</small>' : ''
}
function listingForm() {
  const d = listingDraft
  const [icon, , , hint, hintEN] = categoryTemplate(d.category)
  const row = (name, label, value, action) =>
    b(
      ic(name) +
        '<strong>' +
        label +
        '</strong><span>' +
        value +
        '</span>' +
        ic('next'),
      action,
      '',
      'publish-row',
    )
  const count = [d.pace, d.availability, d.title, ...d.extra].filter(
    Boolean,
  ).length
  const hidden = d.hideFromDialogues
  return (
    '<section class="publish"><div class="publish-head">' +
    b(
      ic('next') + '<span class="sr">' + tr('Назад', 'Back') + '</span>',
      'postBack',
    ) +
    '<h1>' +
    (d.id
      ? tr('Изменить объявление', 'Edit listing')
      : tr('Новое объявление', 'New listing')) +
    '</h1></div><form data-op="post" class="publish-form" data-id="' +
    e(d.id) +
    '">' +
    b(
      ic(icon) +
        '<span><strong>' +
        tr('Категория', 'Category') +
        '</strong><span>' +
        categoryLabel(d.category) +
        '</span></span>' +
        ic('chevron'),
      'changeCategory',
      '',
      'publish-category',
    ) +
    '<label class="publish-description">' +
    ic('document') +
    '<strong>' +
    tr('Описание', 'Description') +
    '</strong>' +
    '<textarea name="body" aria-label="' +
    tr('Описание', 'Description') +
    '" required maxlength="' +
    d.limit +
    '" placeholder="' +
    e(tr(hint, hintEN)) +
    '">' +
    e(d.body) +
    '</textarea>' +
    '<small><span id="listing-length">' +
    d.body.length +
    '</span> / ' +
    d.limit +
    '</small></label>' +
    '<div class="publish-options">' +
    row(
      'pin',
      tr('Геолокация', 'Location'),
      e(d.city) || tr('Выбрать', 'Choose'),
      'postGeo',
    ) +
    row(
      'target',
      tr('Возраст партнёра', 'Partner age'),
      partnerRange(d),
      'postAge',
    ) +
    row(
      'filter',
      tr('Доп. параметры', 'More options'),
      count ? tr('Выбрано · ', 'Selected · ') + count : tr('Уточнить', 'Set'),
      'postOptions',
    ) +
    '</div>' +
    '<div class="publish-privacy">' +
    ic('invisible') +
    b(
      '<strong>' +
        tr('Скрыть от знакомых', 'Hide from people I know') +
        '</strong><small>' +
        tr(
          'Не показывать это объявление тем, с кем уже был чат в приложении.',
          'Hide this listing from anyone you have already chatted with in the app.',
        ) +
        '</small>',
      'togglePrivacy',
      '',
      'privacy-text',
    ) +
    '<button type="button" class="privacy-switch" role="switch" aria-label="' +
    tr('Скрыть от знакомых', 'Hide from people I know') +
    '" aria-checked="' +
    hidden +
    '" data-act="togglePrivacy"></button></div>' +
    (d.legacyExclusions && !d.clearLegacyExclusions
      ? '<div class="publish-privacy"><small>' +
        tr(
          'Прежние ручные исключения сохранены.',
          'Previous manual exclusions are still active.',
        ) +
        '</small>' +
        b(tr('Убрать список', 'Remove list'), 'clearLegacyPrivacy') +
        '</div>'
      : '') +
    '<div class="publish-footer"><button class="dark">' +
    (d.id
      ? tr('Сохранить изменения', 'Save changes')
      : tr('Опубликовать', 'Publish')) +
    '</button><small>' +
    (d.id
      ? tr(
          'Изменения появятся после повторной проверки.',
          'Updates will appear after review.',
        )
      : tr(
          'После проверки объявление появится в ленте на ',
          'After review your listing will appear for ',
        ) +
        V.limits[3] +
        tr(' дн.', ' days.')) +
    '</small></div></form></section>'
  )
}
document.addEventListener('input', (ev) => {
  if (page !== 'post' || ev.target.name !== 'body' || !listingDraft) return
  listingDraft.body = ev.target.value
  $('#listing-length').textContent = String(listingDraft.body.length)
})
function changeListing(k, id) {
  const d = listingDraft
  if (k === 'postBack') {
    if (d.id) {
      listingDraft = null
      page = 'mine'
    } else choosingCategory = true
  } else if (k === 'changeCategory') {
    return modal(
      tr('Категория', 'Category'),
      categories
        .map((key) =>
          b(
            ic(categoryTemplate(key)[0]) +
              categoryLabel(key) +
              (key === d.category ? ic('check') : ''),
            'selectCategory',
            key,
            'category-option',
          ),
        )
        .join(''),
    )
  } else if (k === 'selectCategory') {
    check(categories.includes(id))
    d.category = id
    d.extra = d.extra.filter((g) => g !== id)
    choosingCategory = false
    close()
  } else if (k === 'postGeo') {
    return modal(tr('Геолокация', 'Location'), form(k, geo(d), publishLabel()))
  } else if (k === 'postAge') {
    return modal(
      tr('Возраст партнёра', 'Partner age'),
      form(
        k,
        pair(
          inp(
            'minAge',
            tr('От', 'From'),
            d.minAge,
            'number',
            'min="18" max="110" placeholder="18"',
          ),
          inp(
            'maxAge',
            tr('До', 'To'),
            d.maxAge,
            'number',
            'min="18" max="110" placeholder="110"',
          ),
        ) +
          '<small>' +
          tr(
            'Объявление увидят только участники выбранного возраста.',
            'Only members in this age range will see your listing.',
          ) +
          '</small>',
        publishLabel(),
      ) + b(tr('Не важно', 'Any'), 'clearAge'),
    )
  } else if (k === 'postOptions') {
    return modal(
      tr('Дополнительные параметры', 'More options'),
      form(
        k,
        inp(
          'title',
          tr('Свой заголовок', 'Custom title'),
          d.title,
          'text',
          'maxlength="90" placeholder="' + e(categoryLabel(d.category)) + '"',
        ) +
          sel(
            'pace',
            tr('Как начать знакомство', 'How to connect'),
            options(questions.pace),
            d.pace,
          ) +
          sel(
            'availability',
            tr('Удобное время', 'Availability'),
            options(questions.time),
            d.availability,
          ) +
          '<fieldset><legend>' +
          tr('Дополнительные форматы', 'Additional formats') +
          '</legend>' +
          formats
            .filter((g) => g !== d.category)
            .map((g) => tick('extra', categoryLabel(g), d.extra.includes(g), g))
            .join('') +
          '</fieldset>',
        publishLabel(),
      ),
    )
  } else if (k === 'togglePrivacy') {
    d.hideFromDialogues = !d.hideFromDialogues
  } else if (k === 'clearLegacyPrivacy') {
    d.clearLegacyExclusions = true
  } else if (k === 'clearAge') {
    d.minAge = d.maxAge = ''
    close()
  }
  render()
  if (['postBack', 'selectCategory'].includes(k)) scrollTo(0, 0)
}
function saveListingOption(op, x, data) {
  const d = listingDraft
  if (op === 'postAge') {
    check(
      !x.maxAge || +x.minAge <= +x.maxAge,
      tr('Проверьте диапазон возраста', 'Check the age range'),
    )
    Object.assign(d, { minAge: x.minAge, maxAge: x.maxAge })
  } else if (op === 'postGeo') {
    check(
      x.city.trim() && x.country.trim(),
      tr('Укажите страну и город', 'Enter a country and city'),
    )
    Object.assign(d, { country: x.country.trim(), city: x.city.trim() })
  } else if (op === 'postOptions') {
    Object.assign(d, {
      title: x.title.trim(),
      extra: data.getAll('extra'),
      pace: x.pace,
      availability: x.availability,
    })
  }
  close()
  render()
}

function paymentLabel(o) {
  if (o.trialAccount && o.status === 'paid' && o.days === 90)
    return tr('90 дней бесплатно', '90 days free')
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
  if (!V.staffAccess && u.status === 'approved' && !u.needsPhoto && (u.sex === 'm' || !V.access))
    return managerCard(u)
  if (!z || u.status !== 'approved' || u.needsPhoto || V.staffAccess)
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
    (!demo && V.access ? managerCard(u, 'base') : '') +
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

const prompts = {
  meeting: ['Какое первое свидание вам ближе?', 'Your ideal first date?'],
  pace: ['Как начнём знакомство?', 'How do you like to connect?'],
  character: ['Какая черта лучше описывает вас?', 'What describes you best?'],
  value: ['Что для вас важнее всего в общении?', 'What matters most to you?'],
  time: ['Когда вам удобнее встречаться?', 'When do you prefer to meet?'],
  distance: ['Где готовы знакомиться?', 'Where would you like to meet?'],
}
const enChoices = [
  [
    'Coffee and a walk',
    'Dinner',
    'A cultural event',
    'Outdoor activities',
    'A spontaneous meeting',
  ],
  ['Text first', 'Call first', 'Meet right away'],
  ['Calm', 'Energetic', 'Outgoing', 'Curious'],
  [
    'Honesty',
    'Kindness',
    'Sense of humor',
    'Respecting boundaries',
    'Shared interests',
  ],
  ['Weekday afternoons', 'Weekday evenings', 'Weekends', 'Flexible'],
  ['My city', 'Other cities', 'Worldwide'],
  [
    'Travel',
    'Cinema',
    'Music',
    'Sports',
    'Art',
    'Books',
    'Cooking',
    'Technology',
    'Dancing',
    'Nature',
    'Fashion',
    'Gaming',
  ],
]
Object.values({ ...questions, interests }).forEach((list, i) =>
  list.forEach((v, j) => labelsEN.set(v, enChoices[i][j])),
)
function choices(name, values, active, multi = false) {
  return (
    '<div class="picks">' +
    values
      .map(
        (v) =>
          '<label><input type="' +
          (multi ? 'checkbox' : 'radio') +
          '" name="' +
          name +
          '" value="' +
          e(v) +
          '" ' +
          (multi ? '' : 'required ') +
          ((multi ? active?.includes(v) : active === v) ? 'checked' : '') +
          '><span>' +
          e(tr(v)) +
          '</span></label>',
      )
      .join('') +
    '</div>'
  )
}
function options(list) {
  return {
    '': tr('Любой вариант', 'Any'),
    ...Object.fromEntries(list.map((v) => [v, tr(v)])),
  }
}
function answersView(p) {
  const a = p.answers
  if (!a) return ''
  return (
    '<div class="quiz-summary">' +
    wrap(a.interests.map((v) => tag(tr(v))).join('')) +
    Object.keys(questions)
      .filter((k) => a[k])
      .map(
        (k) =>
          '<div><small>' +
          tr(...prompts[k]) +
          '</small><strong>' +
          e(tr(a[k])) +
          '</strong></div>',
      )
      .join('') +
    '</div>'
  )
}
let basics
function quiz(data) {
  basics = data
  const a = data.answers || V.me.draft?.answers || V.me.answers || {}
  const woman = data.sex === 'w'
  const completing = V.entryStep === 'details'
  modal(
    tr('О вас', 'About you'),
    form(
      'register',
      '<div class="steps done">' +
        tr('Шаг 2 из 2 · Знакомство', 'Step 2 of 2 · Your preferences') +
        '</div>' +
        '<fieldset><legend>' +
        tr('Ваши интересы · от 1 до 5', 'Your interests · pick 1 to 5') +
        '</legend>' +
        choices('interests', interests, a.interests, true) +
        '</fieldset>' +
        Object.entries(questions)
          .map(
            ([k, vs]) =>
              '<fieldset><legend>' +
              tr(...prompts[k]) +
              '</legend>' +
              choices(k, vs, a[k]) +
              '</fieldset>',
          )
          .join('') +
        '<p class="next-note">' +
        (completing
          ? tr(
              'После сохранения откроется форма объявления.',
              'Your listing form will open after saving.',
            )
          : woman
            ? tr(
                browserMode
                  ? 'Загрузите фото и запишите видео на сайте. На время проверки доступ к ленте будет закрыт.'
                  : 'Дальше отправьте в бот своё фото для аватара и запишите кружок по заданию. Видео увидит только модератор. На время проверки доступ к ленте будет закрыт.',
                browserMode
                  ? 'Upload a photo and record a video on the website. Access pauses during review.'
                  : 'Next, send a profile photo and a video note to the bot. Only a moderator sees your video. Feed access pauses during review.',
              )
            : tr(
                'Фото по желанию. Для оплаты подписки отправьте код оплаты в поддержку Telegram.',
                'Photo optional. Send your payment code to support on Telegram to subscribe.',
              )) +
        '</p>' +
        tick(
          'consent',
          woman && completing
            ? tr(
                'Согласна на показ анкеты, ответов и фото участникам.',
                'I agree to share my profile, answers and photo with members.',
              )
            : woman
              ? tr(
                  'Согласна на показ анкеты, ответов и фото участникам и проверку кружка модератором.',
                  'I agree to share my profile, answers and photo with members and to moderator review of my video.',
                )
              : tr(
                  'Согласен на показ анкеты и ответов участникам.',
                  'I agree to share my profile and answers with members.',
                ),
          false,
          '1',
          'required',
        ),
      completing
        ? tr('Перейти к объявлению', 'Create listing')
        : woman
          ? tr('Перейти к проверке', 'Continue to review')
          : tr('Завершить анкету', 'Complete profile'),
    ) + b(ic('back') + tr('Назад', 'Back'), 'backBasics', '', 'outline'),
  )
}
function telegramLink(url, label) {
  return (
    '<a data-telegram class="dark" href="' +
    e(url) +
    '" target="_blank" rel="noopener noreferrer">' +
    ic('plane') +
    label +
    '</a>'
  )
}
document.addEventListener('click', (ev) => {
  const a = ev.target.closest('a[data-telegram]')
  if (a && tg?.openTelegramLink) {
    ev.preventDefault()
    tg.openTelegramLink(a.href)
  }
})
function managerCard(
  u,
  plan = 'base',
  amount,
  days = 30,
) {
  const premium = plan === 'premium'
  const awaitingAccess = !demo && !premium && u.role === 'user' &&
    (u.sex === 'm' || (u.sex === 'w' && u.photo)) && !V.access && !(u.base > Date.now()) &&
    (V.entryStep === 'payment' || u.status === 'approved')
  const autoArrival = awaitingAccess && !u.accessRequestedAt && !u.managerRequest &&
    !(u.managerReply && Date.now() - u.managerReply <= 3600000)
  const renewing = !!u[plan]
  const code = u.paymentCode
  const support = V.manager
  const price = amount ?? (premium ? V.premiumPrice : V.basePrice)
  const options = !premium && amount == null ? V.baseOptions : null
  const termLabel = (t) =>
    t.months === 1 ? tr('1 месяц', '1 month') : tr('3 месяца', '3 months')
  const contact = (key, label, term) =>
    telegramLink(
      paymentLink(support, code, key, !!u[key], language === 'en', term),
      label,
    )
  const title = premium
    ? tr(
        renewing ? 'Продлить Premium' : 'Подписка Premium',
        renewing ? 'Renew Premium' : 'Premium subscription',
      )
    : tr(
        renewing ? 'Продление подписки' : 'Оплата подписки',
        renewing ? 'Renew subscription' : 'Subscription payment',
      )
  return (
    '<section class="next-card stack payment-card"' +
    (autoArrival ? ' data-payment-arrival' : '') + '><h2>' +
    title +
    '</h2>' +
    (options
      ? '<div class="payment-terms">' +
        options.map((term) =>
          '<div class="payment-term"><span>' + termLabel(term) +
          '</span><strong>$' + money(term.price) + '</strong></div>',
        ).join('') + '</div>'
      : premium || amount != null ? '<strong class="entry-price">' +
        money(price) +
        ' USDT <small> / ' +
        days +
        tr(' дней', ' days') +
        '</small></strong>' : '') +
    (awaitingAccess && u.status !== 'rejected'
      ? '<div class="payment-trial">' + form(
          'redeemTrial',
          inp('code', tr('Промокод', 'Promo code'), '', 'text',
            'required maxlength="32" autocomplete="off" spellcheck="false"'),
          tr('Применить промокод', 'Apply promo code'),
        ) + '</div>'
      : '') +
    '<p>' +
    tr(
      'Скопируйте персональный код и отправьте его в поддержку @',
      'Copy your personal payment code and send it to @',
    ) +
    e(support) +
    tr(
      ' в Telegram. Поддержка пришлёт инструкции по оплате.',
      ' on Telegram for payment instructions.',
    ) +
    '</p>' +
    '<div class="payment-reference"><span><small>' +
    tr('Код оплаты', 'Payment code') +
    '</small><strong dir="ltr">' +
    e(code) +
    '</strong></span>' +
    b(
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="3"/><path d="M15 5a2 2 0 0 0-2-2H6a3 3 0 0 0-3 3v8a2 2 0 0 0 2 2"/></svg>' +
        tr('Скопировать', 'Copy'),
      'copyPaymentCode',
      '',
      'outline',
    ) +
    '</div>' +
    (demo
      ? '<small>' +
        tr('Демо · Оплата не требуется', 'Demo · No payment required') +
        '</small>' +
        (V.entryStep === 'payment'
          ? b(
              tr('Демо · Подтвердить оплату', 'Demo · Simulate payment'),
              'requestManager',
              '',
              'dark',
            )
          : '')
      : (web && options
          ? options.map((term) =>
              contact(plan, tr('Выбрать: ', 'Choose: ') + termLabel(term), term),
            ).join('')
          : contact(plan, tr('Написать @', 'Message @') + e(support),
              options?.length === 1 ? options[0] : undefined)) +
        (!premium && V.access
          ? contact(
              'premium',
              tr(
                u.premium ? 'Продлить Premium' : 'Подключить Premium',
                u.premium ? 'Renew Premium' : 'Get Premium',
              ) +
                ' · ' +
                money(V.premiumPrice) +
                ' USDT / ' +
                tr('30 дней', '30 days'),
            )
          : '')) +
    (awaitingAccess
      ? (u.accessRequestedAt || u.managerRequest
          ? '<p role="status">' +
            tr('Заявка отправлена. Оплату проверит администратор.', 'Request sent. An admin will check your payment.') +
            '</p>'
          : u.managerReply && Date.now() - u.managerReply <= 3600000
            ? ''
            : b(
                tr('Отправить заявку на одобрение', 'Submit for approval'),
                'requestManager',
                '',
                'outline',
              ))
      : '') +
    '<small>' +
    tr(
      'После подтверждения оплаты администратор активирует подписку. Никому не передавайте код для входа.',
      'An administrator activates your subscription after payment is confirmed. Never share a sign-in code.',
    ) +
    '</small>' +
    (u.managerMessage
      ? '<div class="yf-reply"><strong>' +
        tr('Ответ поддержки', 'Support reply') +
        '</strong><p>' +
        e(u.managerMessage) +
        '</p></div>'
      : '') +
    b(tr('Обновить статус', 'Check status'), 'refresh', '', 'outline') +
    '</section>'
  )
}
function verification() {
  if (browserMode)
    return panel(
      '<h2>' +
        tr('Фото и видео', 'Photo and video') +
        '</h2><p>' +
        tr(
          'Выберите фото для аватара. Затем выполните задание перед камерой и запишите 5 секунд без звука. После проверки видео удаляется.',
          'Choose an avatar photo, then follow a prompt on camera for five seconds without audio. The video is deleted after review.',
        ) +
        '</p>' +
        b(
          ic('camera') + tr('Пройти проверку', 'Start verification'),
          'browserReview',
          '',
          'dark',
        ),
    )

  return (
    '<section class="next-card stack"><h2>' +
    tr('Фото и кружок', 'Photo and video') +
    '</h2><ol><li>' +
    tr(
      'Откройте бота и отправьте одно своё фото. Оно станет аватаром.',
      'Send one photo to the bot. It will become your profile picture.',
    ) +
    '</li><li>' +
    tr(
      'Дождитесь задания и запишите в боте кружок на 5 секунд.',
      'Wait for the prompt and record a 5-second video note in the bot.',
    ) +
    '</li></ol><small>' +
    tr(
      'Кружок доступен только модератору. После решения запись удалится из базы приложения.',
      'Only moderators see your video. It is deleted from the app database after review.',
    ) +
    '</small>' +
    (demo
      ? b(
          tr('Демо · Пройти проверку', 'Demo · Simulate review'),
          'demoVerify',
          '',
          'dark',
        )
      : telegramLink(
          'https://t.me/' + botName + '?start=verify',
          tr('Перейти в бот', 'Open bot'),
        )) +
    b(tr('Обновить статус', 'Refresh status'), 'refresh', '', 'outline') +
    '</section>'
  )
}
function profileSteps(u) {
  const draft = u.draft?.ticket
  if (draft) return verification()
  if (u.legacyPending)
    return (
      '<p class="next-note">' +
      tr(
        'Регистрация обновилась. Откройте анкету и пройдите короткий тест.',
        'Registration has changed. Open your profile to take the short quiz.',
      ) +
      '</p>'
    )
  if (u.status === 'pending')
    return (
      '<p class="state">' +
      ic('clock') +
      tr('Анкета на проверке', 'Profile under review') +
      '</p>' +
      b(tr('Обновить статус', 'Refresh status'), 'refresh')
    )
  if (u.draft || (u.needsPhoto && u.status === 'approved'))
    return (
      '<p class="next-note">' +
      tr(
        'Обновите анкету и пройдите тест. Для женщин нужны фото и кружок в боте.',
        'Update your profile and answer the questions. Women must submit a photo and a video note in the bot.',
      ) +
      '</p>'
    )
  if (u.status === 'rejected')
    return '<p class="next-note">' + e(u.reason) + '</p>'
  if (u.status === 'approved' && !u.needsPhoto && !V.access)
    return V.paymentReviewPending && u.sex === 'm'
      ? '<p>' +
          tr(
            'Администратор проверяет платёж.',
            'An administrator is reviewing your payment.',
          ) +
          '</p>' +
          b(tr('Обновить статус', 'Refresh status'), 'refresh')
      : managerCard(u)
  return ''
}
function avatarMenu() {
  const u = V.me
  if (u.sex === 'w' && !V.staffAccess)
    return modal(
      tr('Сменить фото', 'Change photo'),
      '<p>' +
        tr(
          browserMode
            ? 'Подтвердите анкету, загрузите новое фото и запишите видео на сайте.'
            : 'Для замены фото подтвердите анкету и отправьте новое фото с кружком в боте. На время проверки лента будет закрыта.',
          browserMode
            ? 'Confirm your details, upload a new photo and record a short video here.'
            : 'Confirm your profile and send a new photo and video note to the bot. Feed access pauses during review.',
        ) +
        '</p>' +
        b(tr('К анкете', 'Continue'), 'profile', '', 'dark'),
    )
  modal(
    tr('Аватар', 'Avatar'),
    form(
      'uploadPhoto',
      '<label class="photo-pick">' +
        ic('camera') +
        tr('Выберите своё фото', 'Choose a picture') +
        '<input type="file" name="file" accept="image/*" required></label><canvas id="photo-preview" width="640" height="640" hidden></canvas><small>' +
        tr(
          'Фото будет видно участникам в объявлениях и чатах.',
          'Your photo will appear in listings and chats.',
        ) +
        '</small>',
      tr('Сохранить фото', 'Save photo'),
    ) +
      (u.photo
        ? b(tr('Убрать фото', 'Remove photo'), 'removePhoto', '', 'outline')
        : b(
            tr('Конструктор аватара', 'Avatar designer'),
            'editAvatar',
            '',
            'outline',
          )),
  )
  bindPhoto()
}
function bindPhoto(onReady = () => {}) {
  const input = D.querySelector('input[type=file]'),
    canvas = $('#photo-preview')
  input.onchange = async () => {
    const file = input.files[0]
    canvas.hidden = true
    onReady()
    if (!file) return
    const url = URL.createObjectURL(file)
    try {
      check(file.size <= 15000000, tr('Фото до 15 МБ', 'Photo up to 15 MB'))
      const img = new Image()
      img.src = url
      await img.decode()
      if (input.files[0] !== file) return
      const size = Math.min(img.width, img.height)
      check(size >= 200, tr('Фото слишком маленькое', 'Image too small'))
      canvas
        .getContext('2d')
        .drawImage(
          img,
          (img.width - size) / 2,
          (img.height - size) / 2,
          size,
          size,
          0,
          0,
          640,
          640,
        )
      canvas.hidden = false
      onReady()
    } catch (err) {
      input.value = ''
      toast(
        err instanceof DOMException
          ? tr('Выберите другое фото', 'Choose a different picture')
          : err.message,
      )
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}
const photos = new Map(),
  pendingPhotos = new Set()
const photoLoader = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries)
    if (isIntersecting) {
      const key = target.dataset.photo
      photoLoader.unobserve(target)
      if (photos.has(key)) target.src = photos.get(key)
      else if (!pendingPhotos.has(key)) queuePhotos.add(key)
    }
  if (queuePhotos.size) void loadPhotos()
})
const queuePhotos = new Set()
let loadingPhotos = false
async function loadPhotos() {
  if (loadingPhotos) return
  loadingPhotos = true
  try {
    while (queuePhotos.size) {
      const keys = [...queuePhotos].slice(0, 12)
      keys.forEach((k) => {
        pendingPhotos.add(k)
        queuePhotos.delete(k)
      })
      try {
        const result = await request({ op: 'photos', keys })
        for (const k of keys)
          if (result[k]) {
            photos.set(k, result[k])
            if (photos.size > 160) photos.delete(photos.keys().next().value)
            document
              .querySelectorAll('img[data-photo="' + k + '"]')
              .forEach((img) => (img.src = result[k]))
          }
      } catch {
        /* The next refresh retries missing images. */
      } finally {
        keys.forEach((k) => pendingPhotos.delete(k))
      }
    }
  } finally {
    loadingPhotos = false
  }
}
new MutationObserver(() => {
  photoLoader.disconnect()
  document
    .querySelectorAll('img[data-photo]:not([src])')
    .forEach((img) => photoLoader.observe(img))
}).observe(document.body, { childList: true, subtree: true })
function referralLink() {
  if (browserMode)
    return location.origin + '/?ref=' + encodeURIComponent(V.me.refCode)
  return 'https://t.me/' + botName + '?start=ref_' + V.me.refCode
}
function conciergeService(u) {
  const saved = Boolean(u.savedMatchmaker)
  return (
    '<article class="service-feature">' +
    b(
      crown +
        '<span class="service-feature-copy"><strong>' +
        tr('Персональный менеджер', 'Personal matchmaker') +
        '</strong><span>' +
        tr('Индивидуальный подбор партнёра', 'Individual matchmaking') +
        '</span><small>' +
        tr('Условия · от $2 000', 'Details · from $2,000') +
        '</small></span>' + ic('next'),
      'conciergeTerms',
      '',
      'service-feature-main',
    ) +
    '<button type="button" class="service-save" data-act="saveMatchmaker" aria-pressed="' +
    saved + '" aria-label="' +
    tr('Персональный менеджер в избранном', 'Personal matchmaker in favorites') +
    '" title="' + (saved ? tr('Убрать из избранного', 'Remove from favorites') : tr('В избранное', 'Save to favorites')) +
    '">' + ic('heart') + '</button></article>'
  )
}
function serviceSupportRow(icon, label, detail, ru, en) {
  return (
    '<a class="profile-row" data-telegram target="_blank" rel="noopener noreferrer" href="' +
    e('https://t.me/' + V.conciergeContact + '?text=' + encodeURIComponent(tr(ru, en))) +
    '">' + ic(icon) + '<span><strong>' + label + '</strong><small>' + detail +
    '</small></span>' + ic('next') + '</a>'
  )
}
function servicesCatalog(u) {
  const offers = uniquePartnerOffers(V.partners)
  return (
    '<section class="service-group" aria-labelledby="own-services"><h2 id="own-services">' +
    tr('От You Found', 'From You Found') + '</h2>' +
    conciergeService(u) +
    '<div class="service-list">' +
    profileRow(
      'sort', tr('Поднять объявление', 'Bump a listing'), 'go', 'mine',
      tr('Для опубликованных объявлений', 'For published listings'),
    ) +
    serviceSupportRow(
      'plane', tr('Разместить рекламу', 'Advertise'),
      tr('Форматы и условия размещения', 'Ad formats and placement terms'),
      'Здравствуйте! Хочу уточнить условия размещения рекламы в You Found.',
      'Hello! I’d like to ask about advertising on You Found.',
    ) +
    serviceSupportRow(
      'chat', tr('Консультация по знакомствам', 'Dating consultation'),
      tr('Советы по анкете и поиску', 'Advice on your profile and search'),
      'Здравствуйте! Хочу уточнить условия персональной консультации в You Found.',
      'Hello! I’d like to ask about a personal consultation on You Found.',
    ) +
    '</div></section><section class="service-group" aria-labelledby="partner-offers"><h2 id="partner-offers" tabindex="-1">' +
    tr('Предложения партнёров', 'Partner offers') + '</h2>' +
    (offers.length
      ? '<div class="service-offers">' + offers.map(offer).join('') + '</div>'
      : '<p class="service-no-offers">' +
        tr('Активных предложений пока нет.', 'No active offers yet.') + '</p>') +
    '</section>'
  )
}
function offer(p) {
  const description = partnerOfferDescription(p)
  return panel(
    '<small>' +
      tr('Реклама', 'Ad') +
      '</small><h3>' +
      e(p.title) +
      '</h3>' +
      (description ? '<p>' + e(description) + '</p>' : '') +
      '<a class="outline" rel="sponsored noopener noreferrer" target="_blank" href="' +
      e(p.link) +
      '">' +
      tr('Подробнее', 'Learn more') +
      ic('arrow') +
      '</a>',
  )
}
function partnersPage() {
  const link = referralLink()
  const reward = V.referralReward || { target: 5, days: 30, earned: false }
  const progress = reward.earned ? reward.target : Math.min(V.referrals, reward.target)
  return (
    '<div class="narrow stack profile-center">' +
    profileBack() + '<h1>' +
    tr('Пригласить друзей', 'Invite friends') +
    '</h1><section class="invite-panel stack">' +
    ic('partners') +
    '<h2>Premium</h2><p>' +
    tr(
      'Пригласите 5 новых участников и получите 30 дней Premium бесплатно. Приглашённый засчитывается один раз: после одобрения верификации или подтверждения оплаты подписки.',
      'Invite 5 new members to get 30 days of Premium free. Each referral counts once, after verification is approved or subscription payment is confirmed.',
    ) +
    '</p><strong>' +
    (reward.earned
      ? tr('Награда начислена: 30 дней Premium', 'Reward added: 30 days of Premium')
      : tr('Подтверждённые приглашения: ', 'Confirmed referrals: ') +
        progress + ' / ' + reward.target) +
    '</strong><progress class="invite-progress" max="' + reward.target +
    '" value="' + progress + '" aria-label="' +
    tr('Прогресс до Premium', 'Progress towards Premium') + '"></progress>' +
    (demo
      ? '<small>' +
        tr('Демо · ссылка не активна', 'Demo · link disabled') +
        '</small>'
      : browserMode
        ? b(tr('Скопировать ссылку', 'Copy link'), 'copyInvite', '', 'dark')
        : telegramLink(
            'https://t.me/share/url?url=' +
              encodeURIComponent(link) +
              '&text=You%20Found%20%C2%B7%2018%2B',
            tr('Поделиться', 'Share'),
          ) +
          b(
            tr('Скопировать ссылку', 'Copy link'),
            'copyInvite',
            '',
            'outline',
          )) +
    '</section>' +
    b(tr('Посмотреть предложения партнёров', 'Browse partner offers'), 'goPartnerOffers', '', 'outline') +
    '</div>'
  )
}
function partnerForm(p = {}) {
  return form(
    'partner',
    inp(
      'title',
      tr('Название предложения', 'Offer title'),
      p.title,
      'text',
      'required maxlength="60"',
    ) +
      area('body', tr('Описание и условия', 'Description and terms'), p.body, 300) +
      inp('link', tr('Ссылка HTTPS', 'HTTPS URL'), p.link, 'url') +
      tick(
        'onSubscription',
        tr('Показывать на экране подписки', 'Show on subscription page'),
        p.onSubscription,
      ),
    p.id ? tr('Сохранить', 'Save') : tr('Разместить', 'Publish'),
    p.id,
  )
}

function edit(previous = null) {
  const staff = V.staffAccess
  const u =
    previous || (staff && V.staffProfileReady ? V.me : V.me.draft) || V.me
  modal(
    tr('Ваша анкета', 'Your profile'),
    form(
      staff ? 'saveStaffProfile' : 'basics',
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
            V.me.sex
              ? { [V.me.sex]: sexes[V.me.sex] }
              : { '': tr('Выберите', 'Choose'), ...sexes },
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
              '<small>Дальше — короткий тест об интересах и общении.</small>',
              '<small>Next, a short quiz about interests and communication.</small>',
            )),
      staff
        ? tr('Сохранить анкету', 'Save profile')
        : tr('Перейти к тесту', 'Take the quiz'),
    ),
  )
  if (previous?.answers)
    D.querySelector('form').previousAnswers = previous.answers
}
const chats = createChats({
  D,
  tr,
  e,
  ic,
  b,
  avatar,
  view: () => V,
  request,
  close,
  toast,
  render,
  sync,
  demo,
  updateMarkup,
  unread,
})
function drawChat(t) {
  chats.show(t)
}
const timeline = createTimeline({b,e,form,sel,inp,request,render,toast,view:()=>V,demo})
const sections = () =>
  [
    ['Обзор', 'manage'],
    ['Проверки', 'review'],
    ['Объявления', 'review'],
    ['Жалобы', 'review'],
    ['Активность', 'manage'],
    ['Участники', 'users'],
    ['Тарифы', 'manage'],
    ['Партнёры', 'marketing'],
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
  const pending = (A.profiles?.length || 0) + (A.accessRequests?.length || 0)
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
    (V.rights.review && section !== 'Проверки' && pending
      ? b(
          ic('camera') +
            tr('Заявки на проверку', 'Pending reviews') +
            '<span class="admin-review-count">' +
            pending +
            '</span>',
          'section',
          'Проверки',
          'admin-review-link',
        )
      : '') +
    '</div>'
  )
}
function applicantButton(p) {
  const url = applicantLink(p, botName)
  if (!url)
    return '<small class="applicant-unlinked">' + tr('Telegram не привязан', 'Telegram not linked') + '</small>'
  const name = p.telegram.username
  const label = name
    ? tr('Профиль Telegram', 'Telegram profile') + ' · @' + e(name)
    : tr('Профиль через бота', 'Profile via bot')
  return '<div class="applicant-contact">' +
    (demo ? b(ic('plane') + label, 'demoApplicant') : telegramLink(url, label)) +
    '</div>'
}
function accessReviewQueue(requests) {
  return `<section class="stack access-queue" aria-label="${tr('Заявки на подписку', 'Subscription requests')}">
    <div class="access-queue-heading"><h2>${tr('Заявки на подписку', 'Subscription requests')}</h2>${tag(requests.length)}</div>` +
    (requests.length
      ? requests.map((r) => panel(
          '<div class="access-request-row"><div class="access-request-info"><strong>' +
          e(r.name || tr('Новый участник', 'New member')) +
          '</strong><small>' + (r.sex === 'w' ? tr('Женщина', 'Woman') : tr('Мужчина', 'Man')) +
          ' · ' + (r.fromWeb ? tr('Сайт', 'Website') : 'Telegram') +
          ' · ' + time(r.at) + '</small><small dir="ltr">' + e(r.paymentCode) + '</small></div>' +
          (V.rights.manage
            ? b(tr('Открыть заявку', 'Open request'), 'openAccessRequest', r.id, 'dark')
            : tag(tr('Ждёт администратора', 'Awaiting admin'))) +
          '</div>' + applicantButton(r),
        )).join('')
      : '<p class="access-queue-empty">' +
        tr('Нет заявок на доступ.', 'No access requests.') + '</p>') +
    '</section>'
}
function admin() {
  const A = V.admin,
    tabs = sections()
  if (!tabs.includes(section)) section = tabs[0]
  let body = ''
  if (section === 'Активность' && V.rights.manage) body = timeline.html()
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
      b(tr('Запуски бота и активность', 'Bot starts and activity'), 'section', 'Активность', 'dark') +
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
          users.filter((p) => p.base > Date.now() && ['m', 'w'].includes(p.sex)).length,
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
        b(tr('Обновить заявки', 'Refresh requests'), 'refresh'),
      ) +
      accessReviewQueue(A.accessRequests || []) +
      '<div class="access-queue-heading"><h2>' +
      tr('Видеопроверки', 'Video reviews') + '</h2>' + tag(A.profiles.length) + '</div>' +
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
              applicantButton(p) +
              answersView(p) +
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
            locationText(a) +
            ' · ' +
            a.goals.map((g) => e(categoryLabel(g))).join(', ') +
            ' · ' +
            statuses[a.status] +
            listingDetails(a) +
            (a.status === 'pending'
              ? b(tr('Рассмотреть', 'Review'), 'moderate', a.id)
              : b(tr('Снять публикацию', 'Unlist'), 'removeAd', a.id)),
        ),
      )
      .join('')
  if (section === 'Жалобы')
    body = [...A.reports]
      .sort((a, b) => Number(b.open) - Number(a.open) || b.at - a.at)
      .map((r) =>
        panel(
          tag(
            r.chat
              ? tr('Жалоба на чат', 'Chat report')
              : tr('Жалоба', 'Report'),
            r.open ? 'gold' : '',
          ) +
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
            (r.canReview
              ? b(
                  ic('chat') + tr('Открыть переписку', 'View chat'),
                  'reviewChat',
                  r.id,
                  'dark',
                )
              : r.chat && r.open
                ? '<small>' +
                  tr('Переписка недоступна', 'Conversation unavailable') +
                  '</small>'
                : '') +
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
            'Код оплаты, имя, ID или @username',
            'Payment code, name, ID, or @username',
          ),
          lookup,
          'search',
          '',
        ),
        tr('Найти', 'Search'),
      ) +
      A.users
        .filter((p) => matchMember(p, lookup))
        .sort((a, b) => (b.accessRequestedAt || b.managerRequest || 0) - (a.accessRequestedAt || a.managerRequest || 0))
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
              tag(tr('Код оплаты · ', 'Payment code · ') + e(p.paymentCode)) +
              (p.accessRequestedAt || p.managerRequest
                ? tag(tr('Заявка на подписку', 'Subscription request'))
                : '') +
              reviewShortcut(p),
          ),
        )
        .join('')
  if (section === 'Партнёры')
    body =
      panel(partnerForm()) +
      V.partners
        .map((p) =>
          panel(
            partnerForm(p) +
              b(tr('Удалить', 'Delete'), 'removePartner', p.id, 'danger'),
          ),
        )
        .join('')
  if (section === 'Тарифы') {
    const z = A.settings
    body =
      panel(
        form(
          'conciergeContact',
          inp(
            'conciergeContact',
            tr(
              'Поддержка · Персональный менеджер',
              'Support · Personal matchmaker',
            ),
            V.conciergeContact ? '@' + V.conciergeContact : '',
            'text',
            'required placeholder="@username"',
          ),
          tr('Сохранить контакт', 'Save contact'),
        ),
      ) +
      panel(
        form(
          'manager',
          inp(
            'manager',
            tr(
              'Telegram поддержки для оплаты подписки',
              'Subscription support on Telegram',
            ),
            V.manager ? '@' + V.manager : '',
            'text',
            'required placeholder="@username"',
          ),
          tr('Сохранить контакт', 'Save contact'),
        ),
      ) +
      panel(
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
              'baseQuarter',
              tr('Мужчины · 90 дней, $', 'Men · 90 days, $'),
              z.baseQuarter,
              'number',
            ),
          ) +
            inp(
              'womenBase',
              tr('Женщины · 30 дней, $', 'Women · 30 days, $'),
              z.womenBase,
              'number',
              'required min="1"',
            ) +
            inp(
              'premium',
              tr('Premium отдельно, $', 'Premium, separate, $'),
              z.premium,
              'number',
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
              '</strong><small>' +
              (c.womenTrial
                ? tr('Женщины · 90 дней бесплатно · активаций ', 'Women · 90 days free · redemptions ') + c.used
                : '−' +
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
              date(c.until)) +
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
            (a.action === 'reviewChat'
              ? tr('Просмотр чата по жалобе', 'Reported chat viewed')
              : e(a.action)) +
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
    labeled(tr('Код оплаты', 'Payment code'), e(p.paymentCode)) +
      (R.manage ? '<small class="ev-ip">Загрузка IP…</small>' +
        b('История действий и входов','evPerson',p.uid) : '') +
      reviewShortcut(p) +
      (p.managerRequest
        ? '<p class="next-note">' +
          (p.browserRequest
            ? tr(
                'Заявка с сайта. Отправьте инструкции по оплате в поле ниже. Ответ появится в кабинете участника.',
                'Website request. Send instructions below. They will appear in the member’s account.',
              )
            : tr(
                'Заявка на подписку. Отправьте ответ через бота.',
                'Subscription request. Reply via the bot.',
              )) +
          '</p>'
        : '') +
      (p.uid.startsWith('web-') ? '<small>ID You Found ' : '<small>Telegram ') +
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
      answersView(p) +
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
      (p.uid.startsWith('web-') && !p.browserRequest
        ? ''
        : form(
            'direct',
            area(
              'text',
              p.browserRequest
                ? tr('Ответ на сайте', 'Reply on website')
                : tr('Личное сообщение через бота', 'Direct message via bot'),
            ),
            tr('Отправить', 'Send'),
            id,
          )) +
      (R.manage
        ? form(
            'grant',
            pair(
              sel('plan', tr('Тариф', 'Plan'), plans),
              inp('days', tr('Дней', 'Days'), 30, 'number', 'required min="1" max="3650" list="grant-terms"'),
            ) +
              tick(
                'paymentConfirmed',
                tr('Подтверждаю получение оплаты за подписку', 'I confirm receipt of subscription payment'),
                false,
              ),
            tr('Выдать или продлить доступ', 'Grant or extend access'),
            id,
          ) +
          '<datalist id="grant-terms"><option value="30"></option>' +
            (p.sex === 'w' ? '' : '<option value="90"></option>') + '</datalist>' +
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
      (R.team && p.role !== 'owner' && p.id !== V.me.id
        ? p.uid.startsWith('web-')
          ? '<p class="next-note">' +
            tr(
              'Роль в команде можно назначить после привязки Telegram. Доступ по подписке можно выдать и без привязки.',
              'Link Telegram before assigning a team role. Subscription access can be granted without linking it.',
            ) +
            '</p>'
          : form(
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
  if (R.manage) void timeline.recent(D.querySelector('.ev-ip'),p.uid)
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
function reportForm(k, id, index) {
  const chat = k === 'reportChat'
  const m = V.threads.find((t) => t.id === id)?.messages[index]
  return modal(
    chat
      ? tr('Жалоба на чат', 'Report chat')
      : tr('Жалоба на объявление', 'Report listing'),
    (chat
      ? '<p>' +
        tr(
          'Пока жалоба открыта, модераторы и администраторы смогут прочитать всю переписку в этом чате.',
          'While the report is open, moderators and admins can read this entire conversation.',
        ) +
        '</p>'
      : '') +
      form(
        k,
        (m
          ? '<blockquote>' +
            e(m.text.slice(0, 160)) +
            '</blockquote><input type="hidden" name="message" value="' +
            index +
            '">'
          : '') +
          area('reason', tr('Что произошло?', 'What happened?'), '', 400),
        tr('Отправить модератору', 'Send to moderator'),
        id,
      ) +
      (chat ? b(tr('Вернуться в чат', 'Back to chat'), 'chat', id) : ''),
  )
}
let pendingCampaign, quote
async function click(k, id, el) {
  if (k === 'close') return close()
  if (k === 'reviewChat') return chats.review(id)
  if (k === 'dmFlag') {
    const index = Number(id)
    id = D.querySelector('form[data-op="send"]')?.dataset.id || D.dataset.thread
    if (!id) return
    return reportForm('reportChat', id, index)
  }
  if (k.startsWith('dm')) return chats.act(k, id, el)
  if (['signin', 'signup', 'webSetup', 'webConnect'].includes(k))
    return browserForm(k, { tr, b, tick, form, inp, modal, botName })
  if (k === 'telegramLogin')
    return telegramForm({ tr, modal, form, inp, botName, b, ref: params.get('ref') })
  if (k === 'moreLogins') {
    const extra = $('#more-logins')
    extra.hidden = !extra.hidden
    el.setAttribute('aria-expanded', String(!extra.hidden))
    if (!extra.hidden && el.getBoundingClientRect().bottom > innerHeight)
      el.scrollIntoView({ block: 'end' })
    return
  }
  if (k === 'webInstall' && browserMode)
    return modal(
      tr('На главный экран', 'Add to Home Screen'),
      homeScreenHelp(tr, /Android/i.test(navigator.userAgent)),
      'browser-dialog',
    )
  if (k === 'webPrivacy')
    return modal(
      tr('Конфиденциальность', 'Privacy'),
      '<p>' + privacyText(tr) + '</p>',
      'browser-dialog',
    )
  if (k === 'webAbout')
    return modal(
      tr('Как это работает', 'How it works'),
      '<p>' +
        tr(
          'Для доступа нужна подписка. Женщины сначала проходят проверку по фото и видео. Подписку можно оплатить через менеджера или активировать промокодом.',
          'A subscription is required. Women complete a photo and video review first. Pay through support or activate a promo code.',
        ) +
        '</p><p>' +
        tr(
          'Заполните анкету, опубликуйте объявление или откликнитесь на понравившееся. Переписка останется внутри You Found.',
          'Complete your profile, post a listing or reply to one you like. Chat inside You Found.',
        ) +
        '</p>',
      'browser-dialog',
    )
  if (!V) return
  if (k === 'browserReview') {
    stopReview = reviewDialog({
      tr,
      modal,
      request,
      bindPhoto,
      toast,
      finish: async () => {
        close()
        await sync()
      },
    })
    return
  }

  const u = V.me,
    A = V.admin,
    a = ad(id)
  if (sending && page === 'post') return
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
    [
      'staffDemoListing',
      'staffDemoReply',
      'staffDemoChat',
      'staffDemoAnswer',
    ].includes(k)
  ) {
    const context = staffDemoContext(id)
    if (!context) return
    const { ad: sample, state, chat } = context
    if (k === 'staffDemoChat' || (k === 'staffDemoReply' && chat))
      return openStaffDemoChat(id)
    if (k === 'staffDemoAnswer') {
      if (!chat || chat.messages.some((m) => m.from === chat.to)) return
      const author = state.users.find((p) => p.id === chat.to)
      run(
        state,
        author,
        {
          op: 'send',
          id: chat.id,
          text: tr('Привет! Спасибо за отклик.', 'Hi! Thanks for replying.'),
        },
        false,
      )
      return openStaffDemoChat(id)
    }
    if (k === 'staffDemoReply')
      return modal(
        tr('Тестовый отклик', 'Test reply'),
        staffDemoNote() +
          '<strong>' +
          e(sample.title) +
          '</strong>' +
          form(
            'staffDemoReply',
            area('text', tr('Первое сообщение', 'First message'), '', 2000),
            tr('Отправить отклик', 'Send reply'),
            id,
          ),
      )
    return modal(
      e(sample.title),
      staffDemoNote() +
        author(sample.author) +
        '<p>' +
        e(sample.body) +
        '</p>' +
        listingDetails(sample) +
        staffDemoAction(sample),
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

  if (k === 'listingTab' && ['active', 'review', 'archive'].includes(id)) {
    listingTab = id
    return render()
  }
  if (k === 'copyPaymentCode') {
    try {
      await navigator.clipboard.writeText(u.paymentCode)
      toast(tr('Код оплаты скопирован', 'Payment code copied'))
    } catch {
      modal(
        tr('Код оплаты', 'Payment code'),
        '<p>' +
          tr(
            'Выделите и скопируйте код, затем отправьте его в поддержку @',
            'Copy this code and send it to @',
          ) +
          e(V.manager) +
          '</p>' +
          '<input readonly dir="ltr" aria-label="' +
          tr('Код оплаты', 'Payment code') +
          '" value="' +
          e(u.paymentCode) +
          '">',
      )
      const field = D.querySelector('input')
      field.focus()
      field.select()
      field.setSelectionRange(0, field.value.length)
    }
    return
  }
  if (k === 'copyAccountId') {
    await navigator.clipboard.writeText(String(u.uid))
    return toast(tr('ID скопирован', 'ID copied'))
  }
  if (k === 'profileNotification') {
    if (!['alerts', 'promo'].includes(id)) return
    return sync({ op: 'notificationPreference', key: id, enabled: !u[id] })
  }
  if (k === 'saveMatchmaker')
    return sync({ op: 'saveMatchmaker', enabled: !u.savedMatchmaker })
  if (k === 'profileFilters') {
    page = 'feed'
    render()
    return click('filters', '', el)
  }
  if (k === 'profileFaq')
    return modal(
      tr('Частые вопросы', 'FAQ'),
      '<p>' +
        tr(
          'Объявление появится после одобрения. Отклик открывает чат, а дальнейшие сообщения доступны после ответа. Управлять видимостью можно в каждом объявлении.',
          'Listings appear after approval. A reply opens a chat; more messages unlock once the other person replies. Each listing has its own visibility settings.',
        ) +
        '</p>',
    )
  if (k === 'profileNews')
    return modal(
      tr('Что нового', 'What’s new'),
      '<p>' +
        tr(
          'Профиль теперь разбит на разделы. Настройка «Скрыть от знакомых» учитывает переписки в приложении.',
          'The profile now has separate sections. “Hide from people I know” uses your chats in the app.',
        ) +
        '</p>',
    )
  if (k === 'goPartnerOffers') {
    close()
    page = 'services'
    render()
    const heading = $('#partner-offers')
    heading?.focus({ preventScroll: true })
    heading?.scrollIntoView({ block: 'nearest' })
    return sync()
  }
  if (k === 'go') {
    close()
    if (page !== id) {
      page = id
      render()
      scrollTo(0, 0)
    }
    await sync({op:'read',screen:id})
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
      'You Found',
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
  if (k === 'chooseSex') return chooseSex()
  if (k === 'privacy') return privacy()
  if (k === 'chooseEntry') {
    if (id === 'w') return privacy()
    await sync({ op: 'beginEntry', sex: 'm', adult: true })
    close()
    return
  }
  if (k === 'changeEntry') {
    await sync({ op: k })
    return chooseSex()
  }
  if (k === 'profile') return edit()
  if (k === 'verification')
    return u.draft?.ticket
      ? modal(tr('Проверка', 'Review'), verification())
      : edit()
  if (k === 'avatarMenu') return avatarMenu()
  if (k === 'backBasics') {
    const fields = new FormData(D.querySelector('form'))
    return edit({
      ...basics,
      answers: {
        ...Object.fromEntries(fields),
        interests: fields.getAll('interests'),
      },
    })
  }
  if (demo && V.entryStep === 'media' && k === 'demoVerify') {
    U.photo = crypto.randomUUID()
    photos.set(U.photo, '/youfound.jpg')
    run(S, U, { op: 'profile', consent: true, task: 'Demo' })
    const reviewer = Object.assign(person(S, '9999'), { role: 'mod' })
    run(S, reviewer, {
      op: 'verify',
      id: U.id,
      revision: U.revision,
      accept: true,
    })
    return sync()
  }
  if (demo && V.entryStep === 'payment' && k === 'requestManager') {
    U.base = Date.now() + 30 * day
    return sync()
  }
  if (k === 'requestManager') {
    await sync({ op: k })
    return toast(tr('Заявка на одобрение отправлена', 'Access request sent'))
  }
  if (k === 'copyInvite') {
    try {
      await navigator.clipboard.writeText(referralLink())
      toast(tr('Ссылка скопирована', 'Copied'))
    } catch {
      modal(
        tr('Ссылка', 'Link'),
        '<input readonly value="' + e(referralLink()) + '">',
      )
      D.querySelector('input').select()
    }
    return
  }
  if (k === 'conciergeTerms') return managerTerms()
  if (k === 'alerts') return alertsPanel()
  if (k === 'rate') {
    const t = V.threads.find((t) => t.id === id)
    return modal(
      tr('Оцените общение', 'Rate the conversation'),
      author(t.peer) +
        '<p>' +
        tr(
          'Оцените вежливость и уважение к вашим границам. Рейтинг появится после оценок от трёх собеседников. Свою оценку можно изменить.',
          'Rate courtesy and respect for your boundaries. Ratings appear after three different people have voted. You can update your vote.',
        ) +
        '</p>' +
        form(
          'rate',
          sel(
            'score',
            tr('Ваша оценка', 'Your rating'),
            {
              '': tr('Выберите оценку', 'Choose a rating'),
              1: '1 ★',
              2: '2 ★',
              3: '3 ★',
              4: '4 ★',
              5: '5 ★',
            },
            String(t.myScore || ''),
          ),
          tr('Сохранить', 'Save'),
          id,
        ) +
        b(tr('Вернуться в чат', 'Back to chat'), 'chat', id),
    )
  }
  if (k === 'bookmark') {
    const wide = el.classList.contains('wide')
    await sync({
      op: k,
      id,
      enabled: el.getAttribute('aria-pressed') !== 'true',
    })
    if (wide && el.isConnected) el.outerHTML = bookmark(a, true)
    return
  }
  if (k === 'geo')
    return modal(
      tr('Где искать', 'Location'),
      form('geo', geo(filter, true), tr('Применить', 'Apply')) +
        b(ic('globe') + tr('Весь мир', 'Worldwide'), 'world'),
    )
  if (k === 'world') {
    delete filter.country
    delete filter.city
    close()
    return render()
  }
  if (k === 'sort')
    return modal(
      tr('Сортировка', 'Sort'),
      Object.entries(sorts())
        .map(([key, title]) =>
          b(
            title + ((filter.sort || '') === key ? ic('check') : ''),
            'sortBy',
            key,
          ),
        )
        .join(''),
    )
  if (k === 'sortBy') {
    filter.sort = id
    close()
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
        inp(
          'q',
          tr('Поиск по тексту', 'Keywords'),
          filter.q,
          'search',
          'maxlength="100"',
        ) +
          geo(filter, true) +
          sel(
            'format',
            tr('Формат знакомства', 'Type of connection'),
            Object.fromEntries([
              ['', tr('Любой вариант', 'Any')],
              ...formats.map((g) => [g, categoryLabel(g)]),
            ]),
            goal,
          ) +
          pair(
            inp(
              'min',
              tr('Возраст от', 'Minimum age'),
              filter.min,
              'number',
              'min="18" max="110" placeholder="18"',
            ),
            inp(
              'max',
              tr('До', 'Up to'),
              filter.max,
              'number',
              'min="18" max="110" placeholder="110"',
            ),
          ) +
          sel(
            'interest',
            tr('Общий интерес', 'Interest'),
            options(interests),
            filter.interest || '',
          ) +
          sel(
            'meeting',
            tr('Первое свидание', 'First date'),
            options(questions.meeting),
            filter.meeting || '',
          ) +
          tick('photo', tr('Только с фото', 'With photo only'), filter.photo) +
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
  if (
    page === 'post' &&
    listingDraft &&
    [
      'postBack',
      'selectCategory',
      'changeCategory',
      'postGeo',
      'postAge',
      'postOptions',
      'togglePrivacy',
      'clearLegacyPrivacy',
      'clearAge',
    ].includes(k)
  )
    return changeListing(k, id)
  if (k === 'post')
    return page === 'post'
      ? scrollTo(0, 0)
      : V.staffAccess && !V.staffProfileReady
        ? edit()
        : post(a)
  if (k === 'ad' || k === 'person') {
    await sync({ op: 'view', id, person:k==='person' })
    return modal(
      k === 'ad' ? e(a.title) : tr('Профиль', 'Profile'),
      author(a.author) +
        '<small>' +
        tr('Рейтинг общения · ', 'Conversation rating · ') +
        scoreText(a.author) +
        '</small>' +
        (k === 'ad'
          ? '<p>' +
            e(a.body) +
            '</p>' +
            (a.city !== a.author.city || a.country !== a.author.country
              ? '<small>' + ic('pin') + ' ' + locationText(a) + '</small>'
              : '') +
            '<div class="formats">' +
            a.goals
              .map((g) =>
                tag(categoryLabel(g), g === formats[0] ? 'single' : 'regular'),
              )
              .join('') +
            '</div>' +
            listingDetails(a) +
            b(tr('Профиль автора', 'Author’s profile'), 'person', id)
          : answersView(a.author) +
            '<p>' +
            e(a.author.bio) +
            tr('</p><small>На платформе с ', '</p><small>Member since ') +
            date(a.author.created) +
            '</small>') +
        (k === 'ad'
          ? respond(a)
          : b(tr('К объявлению', 'Back to listing'), 'ad', id)) +
        bookmark(a, true) +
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
    if (!V.threads.some((t) => t.id === id)) await sync()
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
    return chats.update(id, true)
  }
  if (['report', 'reportChat'].includes(k)) return reportForm(k, id)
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
  if (k.startsWith('ev') && V.rights.manage) {
    close()
    page='admin'
    section='Активность'
    if(k==='evPerson')scrollTo(0,0)
    return timeline.action(k,id)
  }
  if (k === 'section') {
    if (!sections().includes(id)) return
    const inNav = !!el?.closest('.admin-nav')
    section = id
    if (id === 'Активность') return timeline.load({mode:'starts',q:'',uid:'',source:'',days:0})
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
  if (k === 'demoApplicant' && demo) return toast(tr('Демо · вымышленная заявка', 'Demo · fictional request'))
  if (k === 'openAccessRequest' && V.rights.manage) {
    const r = A.accessRequests?.find((p) => p.id === id)
    check(r, tr('Заявка уже обработана. Обновите список.', 'This request has already been processed. Refresh the list.'))
    return modal(
      tr('Заявка на доступ', 'Access request'),
      (r.name ? '<strong>' + e(r.name) + '</strong>' : '') +
        applicantButton(r) +
        labeled(tr('Код оплаты', 'Payment code'), e(r.paymentCode)) +
        '<p>' + tr('Сверьте код, сумму и срок подписки перед подтверждением.', 'Confirm the payment code, amount and term before approving.') + '</p>' +
        form(
          'approveAccessRequest',
          '<input type="hidden" name="requestAt" value="' + e(r.at) + '">' +
            sel('days', tr('Срок подписки', 'Subscription term'), Object.fromEntries(
              r.options.map((term) => [term.days, term.days + tr(' дней · $', ' days · $') + money(term.price)]),
            ), '30') +
            tick('paymentConfirmed', tr('Оплата получена', 'Payment received'), false, '1', 'required'),
          tr('Подтвердить и выдать доступ', 'Approve and grant access'),
          id,
        ),
    )
  }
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
        applicantButton(p) +
        (p.photo ? '<div class="compare-photo">' + avatar(p) + '</div>' : '') +
        '<div class="state">' +
        ic('camera') +
        '<span>' +
        tr('Задание · ', 'Prompt · ') +
        e(tr(p.task)) +
        '</span></div>' +
        (!p.photo && !v.demo
          ? '<small>' +
            tr(
              'Для старой заявки нужно запросить фото и новый кружок через бота.',
              'Ask the applicant to submit a photo and a fresh video note in the bot.',
            ) +
            '</small>'
          : '') +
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
        ((v.video && p.photo) || v.demo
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
    link.download = 'You Found.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 2000)
    return
  }
  if (
    [
      'delete',
      'erase',
      'removePartner',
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
async function submit(f) {
  const data = new FormData(f),
    op = f.dataset.op,
    id = f.dataset.id,
    x = { ...Object.fromEntries(data), op, id }
  if (
    ['signup', 'signin', 'telegramCode', 'webSetup', 'webConnect'].includes(op)
  ) {
    const msg = f.querySelector('.yf-error')
    msg.hidden = true
    const payload = {
      op,
      code: x.code,
      login: x.login,
      password: x.password,
      consent: !!x.consent,
      ref: params.get('ref'),
    }
    try {
      if (browserMode) {
        const r = await fetch('/web/account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const answer = await r.json()
        if (!r.ok) throw Error(answer.error)
      } else await request(payload)
      close()
      if (op === 'signup') page = 'feed'
      const applied = await sync()
      if (
        applied &&
        V &&
        !V.me.sex &&
        V.me.status === 'new' &&
        !V.staffAccess &&
        browserMode
      )
        chooseSex()
      if (op === 'webSetup' || op === 'webConnect')
        toast(tr('Аккаунт связан с сайтом', 'Website account linked'))
    } catch (error) {
      if (f.isConnected) {
        msg.textContent = error.message
        msg.hidden = false
      } else if (!error.shown) toast(error.message)
    }
    return
  }
  if (op === 'staffDemoReply' || op === 'staffDemoSend') {
    // These operations only touch browser-memory fixtures; never call sync().
    const context = staffDemoContext(id)
    if (!context || !D.open || !D.contains(f)) return
    const { state, viewer, chat } = context
    run(
      state,
      viewer,
      op === 'staffDemoReply'
        ? { op: 'reply', id, text: x.text }
        : { op: 'send', id: chat?.id, text: x.text },
      false,
    )
    render()
    return openStaffDemoChat(id)
  }
  if (['postGeo', 'postAge', 'postOptions'].includes(op))
    return saveListingOption(op, x, data)
  if (op === 'rate') {
    check(x.score, tr('Выберите оценку', 'Choose a rating'))
    await sync(x)
    return drawChat(V.threads.find((t) => t.id === id))
  }
  if (op === 'geo') {
    Object.assign(filter, { country: x.country.trim(), city: x.city.trim() })
    close()
    return render()
  }
  if (op === 'filters') {
    check(
      !x.max || +x.min <= +x.max,
      tr('Проверьте диапазон возраста', 'Check the age range'),
    )
    goal = x.format
    delete x.format
    x.sort = filter.sort
    x.city = x.city.trim()
    x.country = x.country.trim()
    x.q = x.q.trim()
    filter = x
    delete filter.op
    delete filter.id
    close()
    return render()
  }
  if (op === 'evFilter' && V.rights.manage)
    return timeline.load({q:x.q.trim(), days:Number(x.days), source:x.source || ''})
  if (op === 'lookup' || op === 'analytics') {
    if (op === 'lookup') {
      lookup = x.q.trim()
      return sync()
    }
    adminFilter = x
    close()
    return render()
  }
  if (op === 'redeemTrial') {
    if (await sync(x))
      toast(V.me.sex === 'w'
        ? tr('Подписка на 90 дней активирована', '90-day subscription activated')
        : tr('Доступ на 24 часа активирован', '24-hour access activated'))
    return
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
        tr('Подписка', 'Subscription'),
        managerCard(V.me, id, amount, days),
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
  if (op === 'privacy') {
    await sync({
      op: 'beginEntry',
      sex: 'w',
      consent: !!x.consent,
      adult: !!x.consent,
    })
    close()
    return
  }
  if (op === 'basics') {
    check(['m', 'w'].includes(x.sex), tr('Укажите пол', 'Choose your gender'))
    return quiz({ ...x, answers: f.previousAnswers })
  }
  if (op === 'register') {
    const completing = V.entryStep === 'details'
    const selected = data.getAll('interests')
    check(
      selected.length >= 1 && selected.length <= 5,
      tr('Выберите от 1 до 5 интересов', 'Pick 1 to 5 interests'),
    )
    await sync({
      ...basics,
      ...x,
      answers: undefined,
      interests: selected,
      adult: !!basics.adult,
      consent: !!x.consent,
    })
    basics = null
    close()
    if (completing && V.access) {
      page = 'feed'
      render()
      scrollTo(0, 0)
      return post()
    }
    page = 'me'
    render()
    scrollTo(0, 0)
    return
  }
  if (op === 'uploadPhoto') {
    const canvas = $('#photo-preview')
    check(!canvas.hidden, tr('Выберите фото', 'Choose a picture'))
    await sync({ op, image: canvas.toDataURL('image/jpeg', 0.9) })
    close()
    return
  }
  if (op === 'grant' || op === 'approveAccessRequest') x.paymentConfirmed = data.has('paymentConfirmed')
  if (op === 'partner') x.onSubscription = data.has('onSubscription')
  if (op === 'post') {
    const d = listingDraft
    check(
      d && d.owner === V.me.id && id === d.id && d.category && x.body.trim(),
      tr('Добавьте описание', 'Enter a description'),
    )
    if (!d.city || !d.country) return changeListing('postGeo')
    Object.assign(x, {
      category: d.category,
      goals: [d.category, ...d.extra],
      title: d.title,
      body: x.body.trim(),
      city: d.city,
      country: d.country,
      minAge: d.minAge,
      maxAge: d.maxAge,
      pace: d.pace,
      availability: d.availability,
      hideFromDialogues: d.hideFromDialogues,
      ...(d.clearLegacyExclusions ? { exclusions: '' } : {}),
    })
  }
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
  if (op === 'send') return chats.send(f)
  if (op === 'reportChat' && x.message != null) x.message = Number(x.message)
  await sync(x)
  if (op === 'reportChat' || op === 'report') {
    close()
    toast(tr('Жалоба отправлена', 'Report submitted'))
    return
  }
  close()
  if (op === 'reply') {
    page = 'chats'
    render()
    // The first message may have just hidden the listing from this viewer.
    const chat = existing(id)
    if (chat) drawChat(chat)
    return
  }
  if (op === 'post') {
    listingDraft = null
    page = 'mine'
    render()
    scrollTo(0, 0)
  }
  toast(
    op === 'verify'
      ? x.accept
        ? tr('Верификация подтверждена', 'Verification approved')
        : tr('Заявка отклонена', 'Request rejected')
      : op === 'approveAccessRequest'
        ? tr('Доступ выдан', 'Access granted')
        : op === 'post'
        ? tr('Отправлено на проверку', 'Submitted for review')
        : tr('Сохранено', 'Saved'),
  )
}
document.addEventListener('keydown', (ev) => {
  const menu = H.querySelector('.language-picker[open]')
  if (!menu || ev.key !== 'Escape') return
  menu.open = false
  menu.querySelector('summary').focus({ preventScroll: true })
  ev.preventDefault()
})
document.addEventListener('click', async (ev) => {
  const menu = H.querySelector('.language-picker[open]')
  if (menu && !menu.contains(ev.target)) menu.open = false
  const el = ev.target.closest('[data-act]')
  if (!el) return
  if (el.dataset.act === 'checkChannel') {
    $('output').hidden = true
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
      H.querySelector('.language-picker summary')?.focus({
        preventScroll: true,
      })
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
    H.querySelector('.language-picker summary')?.focus({ preventScroll: true })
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
if (browserMode && document.documentElement.dataset.guest === 'true')
  showCampaign()
else
  sync({op:'read',screen:'open'})
    .then(() => {
      if (params.has('activity') && V?.rights.manage) {
        page='admin'
        section='Активность'
        return timeline.load()
      }
      const review = params.get('review')
      if ((review === 'access' || review === 'listings') && V?.rights.review) {
        page = 'admin'
        section = review === 'listings' ? 'Объявления' : 'Проверки'
        render()
        if (review === 'access' && V.rights.manage) {
          const request = V.admin.accessRequests?.find((r) =>
            r.id === params.get('request') && String(r.at) === params.get('at')
          )
          if (request) return click('openAccessRequest', request.id)
        }
      }
      if (showcase && params.has('avatar')) openAvatar()
      if (params.get('create') === '1') {
        if ($('.first-screen') || document.body.classList.contains('mini-campaign'))
          chooseSex()
        else if (V?.access && !V.staffAccess) post()
      }
    })
    .catch((err) => {
      if (!err.shown) {
        if ($('.splash'))
          M.innerHTML =
            empty(
              tr(
                'Не удалось загрузить You Found. Проверьте подключение.',
                'Could not load You Found. Check your connection.',
              ),
            ) + tr('<a href="">Повторить</a>', '<a href="">Try again</a>')
        else toast(err.message)
      }
    })
if (!demo)
  setInterval(async () => {
    if (
      document.hidden ||
      pendingSyncs ||
      sending ||
      !V ||
      H.querySelector('.language-picker[open]') ||
      M.querySelector('.admin-more[open]') ||
      page === 'staffPreview' ||
      page === 'post' ||
      D.open ||
      (page === 'admin' && document.querySelector('main form'))
    )
      return
    try {
      await sync({ op: 'activity' })
    } catch (err) {
      if (!err.shown) toast(err.message)
    }
  }, 5000)
