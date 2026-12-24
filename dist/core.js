import { placeMatches } from './places.js'
import { avatarRecipe } from './avatar.js'

export const day = 86400000,
  formats = [
    'Разовые встречи',
    'Содержание',
    'Серьёзные отношения',
    'Путешествия',
    'Отдых и досуг',
    'Общение',
    'Другое',
  ],
  roles = {
    owner: 'Владелец',
    admin: 'Администратор',
    mod: 'Модератор',
    support: 'Поддержка',
    marketing: 'Маркетолог',
    finance: 'Финансы',
    user: 'Участник',
  }
export const categories = formats.slice(2)
export function categoryName(key) {
  return key === 'Серьёзные отношения'
    ? 'Знакомства и отношения'
    : key === 'Путешествия'
      ? 'Совместные путешествия'
      : key
}
export const descriptionLimit = (ad) => Math.max(500, ad?.body?.length || 0)
export function hiddenHandles(input = '') {
  check(typeof input === 'string' && input.length <= 2000)
  const names = [
    ...new Set(
      input
        .split(/[\s,;]+/)
        .filter(Boolean)
        .map((name) => name.replace(/^@/, '').toLowerCase()),
    ),
  ]
  check(
    names.length <= 50 &&
      names.every((name) => /^[a-z][a-z0-9_]{3,31}$/.test(name)),
    'Проверьте @username. Можно указать до 50 имён.',
  )
  return names
}
export const questions = {
  meeting: [
    'Кофе и прогулка',
    'Ужин',
    'Культурное событие',
    'Активный отдых',
    'Спонтанная встреча',
  ],
  pace: ['Сначала переписка', 'Сначала звонок', 'Сразу встреча'],
  character: [
    'Спокойствие',
    'Энергичность',
    'Общительность',
    'Любознательность',
  ],
  value: [
    'Честность',
    'Забота',
    'Чувство юмора',
    'Уважение границ',
    'Общие интересы',
  ],
  time: ['Будни днём', 'Будни вечером', 'Выходные', 'Гибкий график'],
  distance: ['В своём городе', 'В других городах', 'По всему миру'],
}
export const interests = [
  'Путешествия',
  'Кино',
  'Музыка',
  'Спорт',
  'Искусство',
  'Книги',
  'Кулинария',
  'Технологии',
  'Танцы',
  'Природа',
  'Мода',
  'Игры',
]
export const brand = 'You Found'
export const channel = '@youfounddating'
export const channelUrl = 'https://t.me/' + channel.slice(1)
export const botName = 'Youfoundappbot'
function survey(x) {
  const answers = {}
  for (const [k, values] of Object.entries(questions)) {
    check(values.includes(x[k]), 'Ответьте на все вопросы')
    answers[k] = x[k]
  }
  check(
    Array.isArray(x.interests) &&
      x.interests.length >= 1 &&
      x.interests.length <= 5 &&
      new Set(x.interests).size === x.interests.length &&
      x.interests.every((v) => interests.includes(v)),
    'Выберите от 1 до 5 интересов',
  )
  answers.interests = [...x.interests]
  return answers
}
export function attachReferral(s, uid, start) {
  const ref = /^\/start(?:@\w+)? ref_([0-9a-f-]{36})$/.exec(start)?.[1]
  if (!ref || s.users.some((p) => p.uid === uid)) return
  const inviter = s.users.find((p) => p.refCode === ref && active(p))
  if (inviter && inviter.uid !== uid) person(s, uid).invitedBy = inviter.id
}
const offerText = (value) =>
  String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[^\p{L}\p{N}]+/gu, '')

export const partnerOfferDescription = (offer) =>
  offerText(offer.title) === offerText(offer.body) ? '' : offer.body

const offerDuplicates = (a, b) =>
  Boolean(
    (offerText(a.title) && offerText(a.title) === offerText(b.title)) ||
    (offerText(a.body) && offerText(a.body) === offerText(b.body)),
  )

// Keep stored records editable while hiding legacy duplicates in member views.
export function uniquePartnerOffers(offers) {
  const unique = []
  for (const offer of offers)
    if (!unique.some((existing) => offerDuplicates(existing, offer)))
      unique.push(offer)
  return unique
}
export function searchAds(ads, me, goal, f = {}) {
  const norm = (v) =>
    String(v || '')
      .trim()
      .toLowerCase()
      .replaceAll('ё', 'е')
  const words = norm(f.q).split(/\s+/)
  const list = ads.filter((a) => {
    const p = a.author
    const text = norm(
      [a.title, a.body, a.city, a.country, ...a.goals].join(' '),
    )
    return (
      a.owner !== me &&
      (!goal || a.goals.includes(goal)) &&
      words.every((w) => text.includes(w)) &&
      placeMatches(a, f) &&
      p.age >= (+f.min || 18) &&
      p.age <= (+f.max || 110) &&
      (!f.online || p.online) &&
      (!f.photo || p.photo) &&
      (!f.interest || p.answers?.interests?.includes(f.interest)) &&
      (!f.meeting || p.answers?.meeting === f.meeting) &&
      (!f.days || a.created > Date.now() - f.days * day)
    )
  })
  if (f.sort === 'new') list.sort((a, b) => b.created - a.created)
  if (f.sort === 'online')
    list.sort((a, b) => Number(b.author.online) - Number(a.author.online))
  return list
}
export function check(v, msg = 'Проверьте данные') {
  if (!v) throw Error(msg)
}
const str = (v, n) => {
  check(typeof v === 'string' && v.trim() && v.length <= n)
  return v.trim()
}
const num = (v, min = 0, max = 100000) => {
  v = Number(v)
  check(Number.isInteger(v) && v >= min && v <= max)
  return v
}
const id = () => crypto.randomUUID()
const baseTariffs = { base: 70, baseQuarter: 120, womenBase: 30 }

export function upgradeBaseTariffs(settings) {
  if (settings.baseQuarter === undefined) {
    settings.base = baseTariffs.base
    settings.baseQuarter = baseTariffs.baseQuarter
  }
  settings.womenBase ??= baseTariffs.womenBase
}
export function baseOptions(settings, sex) {
  const price = (key) =>
    Math.round((settings[key] ?? baseTariffs[key]) *
      (100 - (settings.discount ?? 0))) / 100
  if (sex === 'w') return [{ months: 1, days: 30, price: price('womenBase') }]
  return [
    { months: 1, days: 30, price: price('base') },
    { months: 3, days: 90, price: price('baseQuarter') },
  ]
}
export function fresh() {
  return {
    users: [],
    ads: [],
    threads: [],
    reports: [],
    orders: [],
    codes: [],
    campaigns: [],
    jobs: [],
    audit: [],
    settings: {
      ...baseTariffs,
      premium: 50,
      discount: 0,
      w: [5, 1, 3, 14, 72],
      m: [15, 3, 10, 30, 48],
      plus: [0, 10, 50, 60, 6],
    },
  }
}
// A stable billing reference, unrelated to credentials, referral codes and Telegram IDs.
// All writes run under the same platform row lock.
const paymentAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function ensurePaymentCode(s, u, used) {
  if (u.paymentCode) return u.paymentCode
  const taken = used || new Set(s.users.map((p) => p.paymentCode))
  let code
  do {
    const chars = Array.from(
      crypto.getRandomValues(new Uint8Array(8)),
      (b) => paymentAlphabet[b & 31],
    ).join('')
    code = 'YF-' + chars.slice(0, 4) + '-' + chars.slice(4)
  } while (taken.has(code))
  taken.add(code)
  u.paymentCode = code
  return code
}
export function subscriptionSupport(s) {
  return s.subscriptionSupport || 'YouFoundsupport'
}
export function paymentLink(handle, code, plan, renewing, english = false, term) {
  const name = plan === 'premium' ? 'Premium' : english ? 'Basic' : 'Основной'
  const period = term
    ? english
      ? `, ${term.months} ${term.months === 1 ? 'month' : 'months'} (${term.days} days), $${term.price}`
      : `, ${term.months} ${term.months === 1 ? 'месяц' : 'месяца'} (${term.days} дней), $${term.price}`
    : ''
  const text = english
    ? `Hello! I’d like to ${renewing ? 'renew' : 'pay for'} my You Found ${name} subscription${period}. My payment code is ${code}.`
    : `Здравствуйте! Хочу ${renewing ? 'продлить' : 'оплатить'} подписку You Found, тариф «${name}»${period}. Мой код оплаты — ${code}.`
  return 'https://t.me/' + handle + '?text=' + encodeURIComponent(text)
}
export function matchMember(p, query) {
  const q = query.trim().replace(/^@/, '')
  const compact = q.replace(/[\s-]/g, '').toUpperCase()
  if (/^YF[A-Z2-9]{8}$/.test(compact))
    return p.paymentCode?.replaceAll('-', '') === compact
  return [p.id, p.name, p.uid, p.username, p.paymentCode]
    .join(' ')
    .toLowerCase()
    .includes(q.toLowerCase())
}

export function person(s, uid) {
  let u = s.users.find((v) => v.uid === uid)
  if (!u) {
    u = {
      uid,
      id: id(),
      role: 'user',
      status: 'new',
      guide: { closed: false },
      created: Date.now(),
      base: 0,
      premium: 0,
      refCode: id(),
      blocked: [],
      last: 0,
    }
    s.users.push(u)
  }
  ensurePaymentCode(s, u)
  return u
}
export function rights(u) {
  const r = u.role,
    full = ['owner', 'admin'].includes(r)
  return {
    team: r === 'owner',
    manage: full,
    review: full || r === 'mod',
    users: full || r === 'support',
    marketing: full || r === 'marketing',
    finance: full || r === 'finance',
  }
}
// These roles are assigned only by authenticated server ownership/team controls.
export const staffAccess = (u) =>
  !!u && !u.banned && ['owner', 'admin'].includes(u.role)
const profileFor = (u) =>
  staffAccess(u) && u.staffProfile ? u.staffProfile : u
const profileReady = (u) => {
  const p = profileFor(u)
  return (
    !!p.name &&
    ['m', 'w'].includes(p.sex) &&
    Number.isInteger(p.age) &&
    p.age >= 18 &&
    p.age <= 110
  )
}
// The account must pass its entry check before completing a public profile.
export function entryStep(u) {
  if (!u.firstEntry || staffAccess(u)) return ''
  if (u.sex === 'm') return u.base > Date.now() ? 'details' : 'payment'
  if (u.status === 'pending') return 'pending'
  if (u.sex === 'w' && u.status === 'approved' && u.photo)
    return u.base > Date.now() ? 'details' : 'payment'
  return u.draft?.ticket && u.privacyAt ? 'media' : 'consent'
}

export const active = (u) =>
  !!u &&
  !u.banned &&
  (staffAccess(u) ||
    (!u.firstEntry &&
      u.status === 'approved' &&
      u.base > Date.now() &&
      (u.sex === 'm' || (u.sex === 'w' && (!!u.photo || u.illustratedDemo === true)))))

export const canRequestBase = (u) =>
  !!u && !u.banned && !staffAccess(u) &&
  ((u.sex === 'm' && (u.status === 'approved' || entryStep(u) === 'payment')) ||
    (u.sex === 'w' && u.status === 'approved' && !!u.photo))
const trialCodes = ['СТАРТ', 'START']
// Same zero-price grant for redemption and the one-time launch migration.
export function activateTrial(s, u, code, days, now) {
  u.base = Math.max(u.base || 0, now + days * day)
  for (const key of [
    'entryReminderAt', 'accessRequestedAt', 'managerRequest',
    'autoAccessRequested', 'browserRequest', 'managerMessage',
  ]) delete u[key]
  // A trial is not a payment and must not qualify for referral rewards.
  s.orders.unshift({
    id: id().replaceAll('-', ''),
    uid: u.uid,
    trialAccount: u.id,
    plan: 'base',
    code,
    amount: 0,
    days,
    created: now,
    paid: now,
    status: 'paid',
    review: 'granted',
    reviewedAt: now,
  })
}
const referralTarget = 5
const referralDays = 30
function referralCount(s, inviter) {
  const paid = new Map()
  for (const o of s.orders)
    if (o.status === 'paid' && o.amount > 0 && o.paid)
      paid.set(o.uid, Math.max(o.paid, paid.get(o.uid) || 0))
  return s.users.filter(
    (p) =>
      p !== inviter &&
      p.invitedBy === inviter.id &&
      p.role === 'user' &&
      !p.banned &&
      !p.illustratedDemo &&
      (p.referralVerifiedAt ||
        (p.sex === 'w' && p.photo && p.revision && p.status === 'approved') ||
        p.referralPaymentAt ||
        paid.get(p.uid) >= p.created),
  ).length
}
function awardReferral(s, inviter, now = Date.now()) {
  if (
    !inviter ||
    inviter.role !== 'user' ||
    inviter.banned ||
    inviter.referralRewardAt ||
    referralCount(s, inviter) < referralTarget
  )
    return
  inviter.premium = Math.max(now, inviter.premium || 0) + referralDays * day
  inviter.referralRewardAt = now
}
function awardInviter(s, member, now) {
  if (member?.invitedBy) awardReferral(s, by(s, member.invitedBy), now)
}
const hasPremium = (u) => u.premium > Date.now()
const plus = (u) => staffAccess(u) || hasPremium(u)
function limits(s, u) {
  return u.limits || s.settings[plus(u) ? 'plus' : u.sex] || s.settings.w
}
const videoVerified = (u) =>
  u.sex === 'w' && u.status === 'approved' && profileFor(u) === u
const publicUser = (u) => {
  const p = profileFor(u)
  return {
    id: u.id,
    name: p.name,
    age: p.age,
    sex: p.sex,
    country: p.country,
    city: p.city,
    bio: p.bio,
    answers: p.answers,
    photo: u.photo,
    created: u.created,
    online: u.last > Date.now() - 300000,
    premium: plus(u),
    subscribedPremium: hasPremium(u),
    avatar: avatarRecipe(u.avatar, p.sex) || undefined,
    profileVerified: videoVerified(u),
  }
}
const by = (s, k) => s.users.find((u) => u.id === k)
const connected = (a, b) =>
  active(a) &&
  active(b) &&
  (!staffAccess(a) || profileReady(a)) &&
  (!staffAccess(b) || profileReady(b)) &&
  profileFor(a).sex !== profileFor(b).sex &&
  !a.blocked.includes(b.id) &&
  !b.blocked.includes(a.id)
const published = (a) =>
  a.status === 'approved' && !a.hidden && a.until > Date.now()
// A real in-app message opens a dialogue, regardless of who wrote first.
const dialoguePeers = (s, userId) => {
  const peers = new Set()
  for (const t of s.threads) {
    if (!t.messages?.length) continue
    if (t.from === userId) peers.add(t.to)
    else if (t.to === userId) peers.add(t.from)
  }
  return peers
}
const visible = (s, u, a, peers) => {
  const author = by(s, a.owner)
  if (!published(a) || !connected(u, author)) return false
  if (
    a.hideFromDialogues === true &&
    (peers || dialoguePeers(s, u.id)).has(a.owner)
  )
    return false
  const age = profileFor(u).age
  if (a.minAge && !(age >= a.minAge)) return false
  if (a.maxAge && !(age <= a.maxAge)) return false
  if (
    a.excluded?.includes(u.username?.toLowerCase()) ||
    a.excludedIds?.some((item) => item.key === u.id)
  )
    return false
  return s.ads
    .filter((i) => i.owner === a.owner && published(i))
    .sort((l, r) => r.bump - l.bump)
    .slice(0, limits(s, author)[1])
    .includes(a)
}
// A virtual viewer, never stored or used for writes. Return only listing-card fields.
export function previewStaffFeed(s, actor, sex) {
  check(staffAccess(actor), 'Нет доступа')
  check(sex === 'm' || sex === 'w', 'Проверьте данные')
  const viewer = { ...actor, staffProfile: { name: 'Preview', age: 18, sex } }
  const peers = dialoguePeers(s, viewer.id)
  return s.ads
    .filter((ad) => ad.owner !== actor.id && visible(s, viewer, ad, peers))
    .sort((a, b) => b.bump - a.bump)
    .map(({ title, body, goals, city, country, bump, owner }) => {
      const {
        name,
        age,
        sex: authorSex,
        city: authorCity,
        country: authorCountry,
        online,
        premium,
        subscribedPremium,
        avatar,
        photo,
        profileVerified,
      } = publicUser(by(s, owner))
      return {
        title,
        body,
        goals,
        city,
        country,
        bump,
        author: {
          name,
          age,
          sex: authorSex,
          city: authorCity,
          country: authorCountry,
          online,
          premium,
          subscribedPremium,
          avatar,
          photo,
          profileVerified,
        },
      }
    })
}
export const entryReminder = 'entry-reminder'
export const entryDelay = (sex) => sex === 'w' ? 10 * 60000 : day
export const registrationNotice = 'staff-registration'
export const paymentReviewNotice = 'staff-payment-review'
export const accessRequestNotice = 'staff-access-request'
export const listingReviewNotice = 'staff-listing-review'
const accessRequestAt = (u) => u?.accessRequestedAt || u?.managerRequest || 0
export const isAccessRequest = (u) =>
  u?.role === 'user' && canRequestBase(u) && accessRequestAt(u) > 0
// Account IDs and payment codes must never become public Telegram links.
export function applicantTelegram(p) {
  if (!p || p.banned || !/^[1-9]\d{0,15}$/.test(p.uid) || !Number.isSafeInteger(Number(p.uid)))
    return
  const name = typeof p.username === 'string' ? p.username.replace(/^@/, '') : ''
  return { username: /^[a-zA-Z][a-zA-Z0-9_]{0,31}$/.test(name) ? name : '' }
}
export function applicantLink(p, bot) {
  if (!p.telegram) return
  if (p.telegram.username)
    return 'https://t.me/' + encodeURIComponent(p.telegram.username) + '?profile'
  // Only a bot can create a Telegram mention by ID. Pass the internal request
  // subject to the bot and authorize the staff member again on /start.
  return 'https://t.me/' + bot + '?start=applicant_' + encodeURIComponent(p.id)
}
export function reviewApplicant(s, actor, id) {
  if (!actor || actor.banned || !rights(actor).review) return
  const p = by(s, id)
  if (p && p !== actor && (isAccessRequest(p) || p.status === 'pending') && applicantTelegram(p))
    return p
}
const reviewContact = (p) => {
  const telegram = applicantTelegram(p)
  return telegram ? { telegram } : {}
}
export const isStaffNotice = (kind) =>
  [registrationNotice, paymentReviewNotice, accessRequestNotice, listingReviewNotice].includes(kind)
export function canNotify(u, kind) {
  if (!u || u.banned || u.uid?.startsWith('web-')) return false
  if (kind === entryReminder)
    return u.role === 'user' && u.alerts !== false && /^[1-9]\d+$/.test(u.uid)
  if (kind === 'manager-reply')
    return Boolean(u.managerReply && u.managerReply >= Date.now() - day)
  if (kind === accessRequestNotice || kind === listingReviewNotice)
    return rights(u).review && u.alerts !== false
  if (isStaffNotice(kind))
    return ['owner', 'admin'].includes(u.role) && u.alerts !== false
  return !!(kind === 'promo' ? u.promo : u.alerts)
}
export function notify(s, u, text, kind = 'service', key = '', extra = {}) {
  if (!canNotify(u, kind)) return
  if (key && s.jobs.some((j) => j.key === key)) return
  s.jobs.push({
    id: id(),
    uid: u.uid,
    text,
    kind,
    key,
    status: 'waiting',
    at: Date.now(),
    ...extra,
  })
}
function staff(s, u, action, target) {
  s.audit.unshift({ at: Date.now(), who: u.uid, action, target })
}
function audience(s, x) {
  return s.users.filter(
    (u) =>
      u.promo &&
      !u.uid.startsWith('web-') &&
      !u.banned &&
      (!x.sex || x.sex === u.sex) &&
      (!x.country || u.country?.toLowerCase() === x.country.toLowerCase()) &&
      (!x.city || u.city?.toLowerCase() === x.city.toLowerCase()) &&
      (!x.inactive || u.last < Date.now() - x.inactive * day) &&
      (!x.segment ||
        {
          plus: plus(u),
          free: !plus(u) && u.base < Date.now(),
          ending: [u.base, u.premium].some(
            (t) => t > Date.now() && t < Date.now() + 3 * day,
          ),
        }[x.segment]),
  )
}
// Messages are append-only. A zero-based position is stable even for older conversations.
export const reactions = ['❤️', '👍', '😂', '🔥', '😮', '😢']
function messageIndex(t, index) {
  check(
    Number.isSafeInteger(index) && index >= 0 && index < t.messages.length,
    'Сообщение не найдено',
  )
  return index
}
function reportThread(s, r) {
  if (!r?.open || !r.threadId) return
  return s.threads.find(
    (t) =>
      t.id === r.threadId &&
      t.ad === r.ad &&
      ((t.from === r.from && t.to === r.owner) ||
        (t.from === r.owner && t.to === r.from)),
  )
}

// Review is separate from participant APIs. A listing report never grants chat access.
export function reviewChat(s, actor, x) {
  const r = s.reports.find((item) => item.id === x.id)
  const t = reportThread(s, r)
  check(
    actor &&
      !actor.banned &&
      rights(actor).review &&
      t &&
      ![t.from, t.to].includes(actor.id),
    'Просмотр переписки недоступен',
  )
  const label = (id) => {
    const user = by(s, id)
    return (user && profileFor(user)?.name) || 'Участник'
  }
  const last =
    x.refresh === true &&
    s.audit.find(
      (a) =>
        a.action === 'reviewChat' && a.who === actor.uid && a.target === r.id,
    )
  if (!last || Date.now() - last.at >= 60000)
    staff(s, actor, 'reviewChat', r.id)
  const version = t.version || 0
  if (
    x.refresh === true &&
    x.count === t.messages.length &&
    x.version === version
  )
    return { unchanged: true }
  return {
    title: t.title,
    reason: r.reason,
    at: r.at,
    message: r.message,
    version,
    reporter: label(r.from),
    reported: label(r.owner),
    messages: t.messages.map(({ from, text, at, replyTo, reactions }) => ({
      reporter: from === r.from,
      text,
      at,
      replyTo,
      reactions: reactions ? Object.values(reactions) : undefined,
    })),
  }
}

export function participantThread(s, u, id) {
  const t = s.threads.find((item) => item.id === id)
  check(t && [t.from, t.to].includes(u.id), 'Нет доступа')
  const peer = by(s, t.from === u.id ? t.to : t.from)
  check(connected(u, peer), 'Нет доступа')
  return { t, peer }
}

function markRead(t, u, through) {
  if (through === undefined) through = t.messages.length - 1
  if (through === -1) return
  messageIndex(t, through)
  let changed = false
  for (let i = through; i >= 0; i--) {
    const m = t.messages[i]
    if (m.from === u.id) continue
    if (m.seen) break
    m.seen = true
    changed = true
  }
  if (changed) t.version = (t.version || 0) + 1
}

export function run(s, u, x, web = true) {
  const now = Date.now(),
    op = x.op,
    R = rights(u),
    v = by(s, x.id),
    a = s.ads.find((i) => i.id === x.id),
    t = s.threads.find((i) => i.id === x.id),
    L = limits(s, u)
  check(!u.banned, 'Доступ приостановлен')
  if (op === 'read' || op === 'activity') {
    u.last = now
    if (op === 'read') awardReferral(s, u, now)
    // Keep an account excluded if it later changes its Telegram handle.
    if (u.username)
      for (const ad of s.ads) {
        if (
          ad.excluded?.includes(u.username.toLowerCase()) &&
          !ad.excludedIds?.some(
            (item) =>
              item.key === u.id && item.handle === u.username.toLowerCase(),
          )
        )
          (ad.excludedIds ||= []).push({
            key: u.id,
            handle: u.username.toLowerCase(),
          })
      }
  }
  const mine = s.ads.filter((i) => i.owner === u.id)
  const count = () =>
    mine.filter(
      (i) => ['pending', 'approved'].includes(i.status) && i.until > now,
    ).length
  const need = () => check(active(u), 'Нет активного доступа')
  const own = () => {
    need()
    check(a && a.owner === u.id)
  }
  const allowed = (b) => check(b, 'Нет доступа')
  const log = () => staff(s, u, op, x.id || '')
  const validLimits = (z) => {
    check(Array.isArray(z) && z.length === 5)
    return z.map((n, i) => num(n, i === 3 ? 1 : 0, 10000))
  }
  if (op === 'finishGuide') {
    if (u.guide && u.role === 'user') u.guide.closed = true
  } else if (op === 'beginEntry') {
    const retry = entryStep(u) === 'consent' && x.sex === 'w'
    allowed(
      !staffAccess(u) &&
        (retry ||
          (u.status === 'new' &&
            !u.firstEntry &&
            !u.sex &&
            !u.name &&
            !u.draft)),
    )
    check(x.adult === true && ['m', 'w'].includes(x.sex))
    if (x.sex === 'w') check(x.consent === true, 'Подтвердите согласие')
    if (!retry) u.entryReminderAt = now + entryDelay(x.sex)
    u.firstEntry ||= now
    u.sex = x.sex
    if (u.sex === 'm') {
      u.managed = true
    } else {
      u.privacyAt = now
      u.draft = { sex: 'w', ticket: id() }
      delete u.challenge
    }
  } else if (op === 'changeEntry') {
    allowed(
      u.firstEntry &&
        !staffAccess(u) &&
        u.status === 'new' &&
        !u.revision &&
        (!accessRequestAt(u) || u.autoAccessRequested === true) &&
        !u.managerReply &&
        !u.base &&
        !u.photo,
    )
    for (const key of [
      'firstEntry',
      'entryReminderAt',
      'sex',
      'privacyAt',
      'draft',
      'challenge',
      'managed',
      'accessRequestedAt',
      'managerRequest',
      'autoAccessRequested',
      'browserRequest',
      'managerMessage',
    ])
      delete u[key]
  } else if (op === 'redeemTrial') {
    allowed(u.role === 'user' && canRequestBase(u))
    const code = typeof x.code === 'string' && x.code.length <= 32
      ? x.code.trim().toUpperCase()
      : ''
    const woman = u.sex === 'w'
    const c = woman
      ? s.codes.find((p) => p.code === code && p.womenTrial === true)
      : trialCodes.includes(code)
        ? s.codes.find((p) => p.code === code) ||
          s.codes.find((p) => trialCodes.includes(p.code))
        : null
    const days = woman ? 90 : 1
    const used = s.orders.filter(
      (o) => (woman ? o.code === code : trialCodes.includes(o.code)) &&
        ['paid', 'new', 'pending', 'hold'].includes(o.status),
    )
    check(
      c?.enabled && ((woman && c.until == null) || c.until > now) &&
        (!c.sex || c.sex === u.sex) &&
        (!c.plan || c.plan === 'base') &&
        (!c.uid || c.uid === u.uid) &&
        (!c.newOnly || now - u.created < 7 * day),
      'Промокод недоступен',
    )
    check(!used.some((o) => o.uid === u.uid || o.trialAccount === u.id),
      'Промокод уже использован')
    check((woman && c.max == null) || used.filter((o) => o.code === c.code).length < c.max, 'Промокод недоступен')
    check(!(u.base > now), 'У вас уже есть активный доступ')
    activateTrial(s, u, c.code, days, now)
  } else if (op === 'requestManager' || op === 'paymentOpened') {
    const automatic = op === 'paymentOpened'
    allowed(
      canRequestBase(u) &&
        (!automatic || (u.role === 'user' && !(u.base > now))),
    )
    const already = accessRequestAt(u) || (u.managerReply && now - u.managerReply <= 3600000)
    if (automatic && already) return
    check(!already, 'Заявка уже принята')
    u.accessRequestedAt = u.managerRequest = now
    u.autoAccessRequested = automatic
    u.browserRequest = web
    delete u.managerMessage
    const code = ensurePaymentCode(s, u)
    for (const m of s.users.filter((p) => p !== u && rights(p).review))
      notify(
        s,
        m,
        (active(u)
          ? 'Новая заявка на продление подписки You Found.'
          : automatic
            ? 'Открыта страница оплаты You Found. Оплата ещё не подтверждена.'
            : 'Новая заявка на одобрение доступа в You Found.') +
          (u.sex === 'w' ? ' Женский тариф, $' + baseOptions(s.settings, 'w')[0].price + ' за 30 дней.' : '') +
          ' Код оплаты: ' + code + '. ' +
          (m.role === 'mod'
            ? 'Оплату проверяет администратор.'
            : 'Проверьте оплату в разделе «Управление» → «Проверки» → «Заявки на подписку».'),
        accessRequestNotice,
        accessRequestNotice + ':' + u.id + ':' + now + ':' + m.id,
        { accessRequestId: u.id, accessRequestAt: now },
      )
  } else if (op === 'approveAccessRequest') {
    allowed(R.manage && v && v !== u)
    check(
      isAccessRequest(v) && String(accessRequestAt(v)) === String(x.requestAt),
      'Заявка уже обработана. Обновите список.',
    )
    check(x.paymentConfirmed === true, 'Подтвердите получение оплаты.')
    const days = Number(x.days)
    check(baseOptions(s.settings, v.sex).some((term) => term.days === days), 'Выберите срок подписки.')
    run(s, u, { op: 'grant', id: v.id, plan: 'base', days, paymentConfirmed: true }, web)
    log()
  } else if (op === 'manager' || op === 'conciergeContact') {
    allowed(R.manage)
    const handle = str(x[op], 80)
      .replace(/^https:\/\/t\.me\//i, '')
      .replace(/^@/, '')
      .replace(/\/$/, '')
    check(
      /^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(handle),
      'Укажите Telegram менеджера',
    )
    s[op] = handle
    if (op === 'manager') s.subscriptionSupport = handle
    log()
  } else if (op === 'partner') {
    allowed(R.marketing)
    s.partners ||= []
    const existing = s.partners.find((p) => p.id === x.id)
    check(!x.id || existing)
    check(existing || s.partners.length < 20, 'До 20 партнёров')
    const url = new URL(str(x.link, 500))
    check(
      url.protocol === 'https:' && !url.username && !url.password,
      'Укажите HTTPS-ссылку',
    )
    const partner = {
      id: existing?.id || id(),
      title: str(x.title, 60),
      body: str(x.body, 300),
      link: url.href,
      onSubscription: x.onSubscription === true,
    }
    check(
      partnerOfferDescription(partner),
      'В описании укажите детали, не повторяйте название.',
    )
    check(
      !s.partners.some((p) => p !== existing && offerDuplicates(p, partner)),
      'Предложение с таким названием или описанием уже есть.',
    )
    if (existing) Object.assign(existing, partner)
    else s.partners.push(partner)
    log()
  } else if (op === 'removePartner') {
    allowed(R.marketing)
    s.partners = (s.partners || []).filter((p) => p.id !== x.id)
    log()
  } else if (op === 'register') {
    const completing = !!u.firstEntry
    if (completing) allowed(entryStep(u) === 'details')
    const answers = survey(x)
    check(x.consent === true, 'Подтвердите согласие')
    run(s, u, { ...x, op: 'saveDraft' })
    if (u.status === 'pending' && !u.photo) {
      u.status = 'new'
      delete u.task
    }
    u.draft.answers = answers
    u.draft.ticket = id()
    // Older clients may submit a questionnaire before the payment/media step.
    if (!completing && !u.revision && !u.base)
      u.entryReminderAt ||= now + entryDelay(u.draft.sex)
    if (completing) delete u.entryReminderAt
    if (u.draft.sex === 'm' || completing) {
      if (u.draft.sex === 'm') u.managed = true
      delete u.firstEntry
      const first = !u.revision
      Object.assign(u, u.draft, {
        status: 'approved',
        reason: '',
        revision: id(),
      })
      delete u.ticket
      delete u.draft
      delete u.task
      if (first)
        for (const m of s.users.filter((p) => staffAccess(p) && p !== u))
          notify(
            s,
            m,
            (completing
              ? 'Новый участник завершил регистрацию. ID '
              : 'Новый участник заполнил анкету. После оплаты выдайте основной доступ в разделе «Участники». ID ') +
              u.uid,
            registrationNotice,
            registrationNotice + ':' + u.id + ':' + m.id,
          )
    }
  } else if (op === 'saveAvatar') {
    check(profileFor(u).name || u.draft, 'Сначала заполните анкету')
    const recipe = avatarRecipe(x.avatar, profileFor(u).sex || u.draft?.sex)
    check(recipe, 'Выберите допустимые настройки аватара')
    u.avatar = recipe
  } else if (op === 'saveStaffProfile') {
    allowed(staffAccess(u))
    const previous = profileFor(u)
    check(
      x.adult === true &&
        ['m', 'w'].includes(x.sex) &&
        (!previous.sex || previous.sex === x.sex),
      'Проверьте анкету и согласие',
    )
    const age = num(x.age, 18, 110)
    check(Number.isInteger(age), 'Укажите возраст целым числом')
    u.staffProfile = {
      name: str(x.name, 40),
      sex: x.sex,
      age,
      city: str(x.city, 60),
      country: str(x.country, 60),
      bio: str(x.bio, 500),
    }
  } else if (op === 'saveDraft') {
    check(
      (u.status !== 'pending' || !u.photo) &&
        x.adult === true &&
        ['m', 'w'].includes(x.sex) &&
        (!u.sex || u.sex === x.sex),
      'Проверьте анкету и согласие',
    )
    u.draft = {
      name: str(x.name, 40),
      sex: x.sex,
      age: num(x.age, 18, 110),
      city: str(x.city, 60),
      country: str(x.country, 60),
      bio: str(x.bio, 500),
    }
    delete u.challenge
  } else if (op === 'profile') {
    check(
      u.draft && u.status !== 'pending' && x.consent === true,
      'Заполните анкету и подтвердите согласие',
    )
    if (u.firstEntry) allowed(entryStep(u) === 'media' && u.photo)
    const registration = u.role === 'user' && u.status === 'new' && !u.revision
    Object.assign(u, u.draft, {
      status: 'pending',
      submittedAt: now,
      revision: id(),
      reason: '',
      task: str(x.task, 200),
    })
    delete u.entryReminderAt
    delete u.draft
    delete u.ticket
    delete u.challenge
    for (const m of s.users.filter((m) => rights(m).review && m !== u)) {
      if (registration && ['owner', 'admin'].includes(m.role)) {
        notify(
          s,
          m,
          'В You Found новый участник. Анкета ждёт видеопроверки в панели управления.',
          registrationNotice,
          registrationNotice + ':' + u.id + ':' + m.id,
          { profileRequestId: u.id, profileRevision: u.revision },
        )
      } else notify(s, m, 'Новая анкета на проверку.', 'service', '', {
        profileRequestId: u.id, profileRevision: u.revision,
      })
    }
  } else if (op === 'verify') {
    check(typeof x.accept === 'boolean')
    allowed(
      R.review &&
        v &&
        v !== u &&
        v.status === 'pending' &&
        v.revision === x.revision,
    )

    v.status = x.accept ? 'approved' : 'rejected'
    v.reason = x.accept ? '' : str(x.reason, 250)
    if (x.accept && v.sex === 'w' && v.photo && v.role === 'user') {
      v.referralVerifiedAt ||= now
      awardInviter(s, v, now)
    }
    delete v.task
    notify(
      s,
      v,
      x.accept
        ? v.sex === 'w' && canRequestBase(v) && !(v.base > now)
          ? 'Верификация пройдена. Откройте You Found и оплатите подписку или введите промокод.'
          : v.firstEntry
            ? 'Верификация пройдена. Заполните анкету в You Found, чтобы создать объявление.'
            : 'Анкета одобрена. Проверьте доступ в You Found.'
        : v.firstEntry
          ? 'Верификацию нужно пройти ещё раз. Причина указана в приложении.'
          : 'Исправьте анкету. Причина в приложении.',
    )
    log()
  } else if (op === 'reviewPayment') {
    allowed(staffAccess(u))
    const o = s.orders.find((p) => p.id === x.id)
    check(
      o?.status === 'paid' && o.review === 'pending',
      'Счёт уже обработан или не оплачен',
    )
    const buyer = s.users.find((p) => p.uid === o.uid)
    check(
      buyer &&
        buyer !== u &&
        !buyer.banned &&
        buyer.status === 'approved' &&
        !staffAccess(buyer),
      'Для выдачи доступа нужна одобренная активная анкета',
    )
    check(
      (o.plan === 'base' && buyer.sex === 'm') || o.plan === 'premium',
      'Неверный тариф',
    )
    buyer[o.plan] = Math.max(now, buyer[o.plan]) + o.days * day
    o.review = 'granted'
    o.reviewedAt = now
    staff(s, u, op, o.id)
    notify(
      s,
      buyer,
      'Доступ активирован администратором. Срок указан в профиле.',
    )
  } else if (op === 'post') {
    need()
    if (staffAccess(u)) check(profileReady(u), 'Заполните свою анкету 18+')
    if (x.id) own()
    check(
      a || mine.filter((i) => i.created > now - 30 * day).length < L[2],
      'Достигнут лимит публикаций за 30 дней',
    )
    if (a && a.until <= now)
      throw Error('Срок истёк. Создайте новое объявление.')
    check(
      (a && ['pending', 'approved'].includes(a.status) && a.until > now) ||
        count() < L[1],
      'Достигнут лимит активных объявлений',
    )
    check(
      Array.isArray(x.goals) &&
        x.goals.length &&
        x.goals.every((g) => formats.includes(g)),
      'Выберите формат',
    )
    const goals = [...new Set(x.goals)]
    const category = x.category || ''
    check(category || x.title)
    if (category)
      check(
        categories.includes(category) && goals[0] === category,
        'Выберите категорию',
      )
    const minAge = x.minAge ? num(x.minAge, 18, 110) : null
    const maxAge = x.maxAge ? num(x.maxAge, 18, 110) : null
    check(!minAge || !maxAge || minAge <= maxAge, 'Проверьте диапазон возраста')
    const pace = x.pace || '',
      availability = x.availability || ''
    check(
      (!pace || questions.pace.includes(pace)) &&
        (!availability || questions.time.includes(availability)),
    )
    check(
      x.hideFromDialogues === undefined ||
        typeof x.hideFromDialogues === 'boolean',
    )
    const hideFromDialogues =
      x.hideFromDialogues ?? a?.hideFromDialogues === true
    // Only the owner may read the exclusion list. Never return matched user IDs.
    const excluded =
      x.exclusions === undefined
        ? a?.excluded || []
        : hiddenHandles(x.exclusions)
    const excludedIds = (a?.excludedIds || []).filter((item) =>
      excluded.includes(item.handle),
    )
    if (excluded.length)
      for (const user of s.users) {
        const handle = user.username?.toLowerCase()
        if (
          handle &&
          excluded.includes(handle) &&
          !excludedIds.some(
            (item) => item.key === user.id && item.handle === handle,
          )
        )
          excludedIds.push({ key: user.id, handle })
      }
    const fields = {
      title: str(x.title || categoryName(category), 90),
      body: str(x.body, descriptionLimit(a)),
      country: str(x.country, 60),
      city: str(x.city, 60),
      category,
      goals,
      minAge,
      maxAge,
      pace,
      availability,
      hideFromDialogues,
      excluded,
      excludedIds,
    }
    const ad = a || {
      owner: u.id,
      id: id(),
      created: now,
      views: [],
      bump: now,
    }
    delete ad.amount
    delete ad.currency
    Object.assign(ad, {
      ...fields,
      status: 'pending',
      submittedAt: now,
      revision: id(),
      reason: '',
      hidden: false,
      until: a?.published && a.until > now ? a.until : now + day * L[3],
    })
    if (!a) s.ads.push(ad)
    for (const m of s.users.filter((m) => rights(m).review && m !== u))
      notify(
        s,
        m,
        a
          ? 'Объявление обновлено и ждёт повторной проверки в You Found.'
          : 'Новое объявление ждёт проверки в You Found.',
        listingReviewNotice,
        listingReviewNotice + ':' + ad.id + ':' + ad.revision + ':' + m.id,
        { listingId: ad.id, listingRevision: ad.revision },
      )
  } else if (op === 'moderate') {
    allowed(
      R.review &&
        a &&
        a.owner !== u.id &&
        a.status === 'pending' &&
        a.revision === x.revision,
    )
    a.status = x.accept ? 'approved' : 'rejected'
    a.reason = x.accept ? '' : str(x.reason, 250)
    if (x.accept) {
      if (!a.published) {
        a.bump = now
        a.published = now
        a.until = now + limits(s, by(s, a.owner))[3] * day
      }
    }
    notify(
      s,
      by(s, a.owner),
      x.accept
        ? 'Объявление одобрено.'
        : 'Объявление отклонено. Причина в приложении.',
    )
    log()
  } else if (op === 'hide') {
    own()
    a.hidden = !a.hidden
  } else if (op === 'archive') {
    own()
    a.status = 'archived'
  } else if (op === 'bump') {
    own()
    check(a.status === 'approved' && a.until > now)
    check(now >= a.bump + L[4] * 3600000, 'Следующее поднятие пока недоступно')
    a.bump = now
  } else if (op === 'notificationPreference') {
    need()
    check(['alerts', 'promo'].includes(x.key) && typeof x.enabled === 'boolean')
    u[x.key] = x.enabled
  } else if (op === 'saveMatchmaker') {
    need()
    check(typeof x.enabled === 'boolean')
    u.savedMatchmaker = x.enabled
  } else if (op === 'bookmark') {
    need()
    allowed(a && visible(s, u, a))
    check(typeof x.enabled === 'boolean')
    const others = (u.saved || []).filter((key) => key !== a.id)
    u.saved = x.enabled ? [a.id, ...others] : others
  } else if (op === 'rate') {
    need()
    allowed(t && [t.from, t.to].includes(u.id))
    const peer = by(s, t.from === u.id ? t.to : t.from)
    allowed(
      connected(u, peer) &&
        [u.id, peer.id].every((key) => t.messages.some((m) => m.from === key)),
    )
    const score = num(x.score, 1, 5)
    s.ratings ||= []
    const previous = s.ratings.find((r) => r.from === u.id && r.to === peer.id)
    if (previous) previous.score = score
    else s.ratings.push({ from: u.id, to: peer.id, score })
  } else if (['view', 'reply', 'report', 'block'].includes(op)) {
    need()
    allowed(a && visible(s, u, a))
    if (op === 'view' && !a.views.includes(u.id)) a.views.push(u.id)
    if (op === 'block') u.blocked.push(a.owner)
    if (op === 'report')
      s.reports.unshift({
        id: id(),
        from: u.id,
        ad: a.id,
        owner: a.owner,
        reason: str(x.reason, 400),
        at: now,
        open: true,
      })
    if (op === 'reply') {
      check(
        !s.threads.some((t) => t.ad === a.id && t.from === u.id),
        'Вы уже откликнулись',
      )
      const recent = s.threads.filter(
        (t) => t.from === u.id && t.created > now - day,
      )
      check(!L[0] || recent.length < L[0], 'Лимит откликов за 24 часа исчерпан')
      check(
        recent.filter((t) => t.created > now - 60000).length < 5,
        'Слишком часто. Подождите минуту.',
      )
      const text = str(x.text, 2000)
      s.threads.unshift({
        id: id(),
        ad: a.id,
        title: a.title,
        from: u.id,
        to: a.owner,
        created: now,
        messages: [{ from: u.id, text, at: now }],
      })
      notify(s, by(s, a.owner), 'Новый отклик на ваше объявление.')
    }
  } else if (
    ['send', 'seen', 'react', 'blockChat', 'reportChat'].includes(op)
  ) {
    const { peer: other } = participantThread(s, u, x.id)
    if (op === 'blockChat') u.blocked.push(other.id)
    if (op === 'reportChat') {
      const reason = str(x.reason, 400)
      const message = x.message == null ? undefined : messageIndex(t, x.message)
      check(
        !s.reports.some(
          (r) =>
            r.open &&
            r.threadId === t.id &&
            r.from === u.id &&
            r.message === message,
        ),
        'Жалоба уже на рассмотрении',
      )
      s.reports.unshift({
        id: id(),
        from: u.id,
        ad: t.ad,
        owner: other.id,
        threadId: t.id,
        message,
        reason,
        at: now,
        open: true,
      })
    }
    if (op === 'seen') markRead(t, u, x.through)
    if (op === 'react') {
      const m = t.messages[messageIndex(t, x.message)]
      check(x.reaction === '' || reactions.includes(x.reaction))
      m.reactions ||= {}
      if (x.reaction) m.reactions[u.id] = x.reaction
      else delete m.reactions[u.id]
      t.version = (t.version || 0) + 1
    }
    if (op === 'send') {
      check(
        t.to === u.id || t.messages.some((m) => m.from === t.to),
        'Дождитесь ответа на первое сообщение',
      )
      const text = str(x.text, 2000)
      const replyTo = x.replyTo == null ? undefined : messageIndex(t, x.replyTo)
      if (x.nonce !== undefined) {
        check(
          typeof x.nonce === 'string' &&
            x.nonce.length > 0 &&
            x.nonce.length <= 96,
        )
        const sent = t.messages.find(
          (m) => m.from === u.id && m.nonce === x.nonce,
        )
        if (sent) {
          check(
            sent.text === text && sent.replyTo === replyTo,
            'Повторите отправку',
          )
          return
        }
      }
      check(
        t.messages.filter((m) => m.from === u.id && m.at > now - 60000).length <
          30,
        'Подождите минуту',
      )
      if (!t.messages.some((m) => m.from === u.id && !m.seen))
        notify(s, other, 'Новое сообщение в You Found.')
      t.messages.push({ from: u.id, text, at: now, nonce: x.nonce, replyTo })
      t.version = (t.version || 0) + 1
    }
  } else if (op === 'unblock') u.blocked = u.blocked.filter((k) => k !== x.id)
  else if (op === 'resolve') {
    allowed(R.review)
    const report = s.reports.find((i) => i.id === x.id)
    check(report?.open, 'Жалоба уже закрыта')
    report.open = false
    log()
  } else if (op === 'removeAd') {
    allowed(R.review && a)
    a.status = 'removed'
    log()
  } else if (op === 'settings') {
    allowed(R.manage)
    s.settings = {
      base: num(x.base),
      baseQuarter: num(x.baseQuarter ?? s.settings.baseQuarter ?? baseTariffs.baseQuarter),
      womenBase: num(x.womenBase ?? s.settings.womenBase ?? baseTariffs.womenBase, 1),
      premium: num(x.premium),
      discount: num(x.discount, 0, 100),
      w: validLimits(x.w),
      m: validLimits(x.m),
      plus: validLimits(x.plus),
    }
    log()
  } else if (op === 'coupon') {
    allowed(R.marketing)
    const code = str(x.code, 32).toUpperCase()
    check(!s.codes.some((c) => c.code === code), 'Код уже существует')
    s.codes.push({
      code,
      percent: num(x.percent, 0, 100),
      fixed: num(x.fixed),
      days: num(x.days, 0, 365),
      max: num(x.max, 1),
      until: now + day * num(x.duration, 1, 3650),
      sex: x.sex,
      plan: x.plan,
      uid: x.uid,
      newOnly: !!x.newOnly,
      enabled: true,
    })
    log()
  } else if (op === 'toggleCode') {
    allowed(R.marketing)
    const c = s.codes.find((c) => c.code === x.id)
    c.enabled = !c.enabled
    log()
  } else if (
    [
      'role',
      'ban',
      'grant',
      'note',
      'limits',
      'recheck',
      'direct',
      'erase',
    ].includes(op)
  ) {
    allowed(v && R.users)
    if (!['note', 'direct'].includes(op))
      allowed(R.manage && (v.role === 'user' || R.team))
    if (op === 'role') {
      allowed(
        R.team &&
          v !== u &&
          v.role !== 'owner' &&
          Object.hasOwn(roles, x.role) &&
          x.role !== 'owner',
      )
      check(
        !v.uid.startsWith('web-'),
        'Для назначения роли участник должен привязать Telegram.',
      )
      v.role = x.role
    }
    if (op === 'ban') {
      allowed(v !== u && v.role !== 'owner')
      v.banned = !v.banned
    }
    if (op === 'grant') {
      allowed(['base', 'premium'].includes(x.plan))
      if (x.plan === 'base') {
        if (v.sex === 'w' && x.paymentConfirmed === true) {
          allowed(canRequestBase(v))
          check(Number(x.days) === 30, 'Выберите срок подписки.')
        }
        delete v.entryReminderAt
        delete v.accessRequestedAt
        delete v.autoAccessRequested
        delete v.managerRequest
        delete v.managerMessage
        delete v.browserRequest
      }
      v[x.plan] = Math.max(now, v[x.plan]) + num(x.days, 1, 3650) * day
      if (x.paymentConfirmed === true && v.role === 'user' && !v.banned) {
        v.referralPaymentAt ||= now
        staff(s, u, 'confirmSubscriptionPayment', v.id)
        awardInviter(s, v, now)
      }
      notify(
        s,
        v,
        v.firstEntry && entryStep(v) === 'details' && x.plan === 'base'
          ? 'Подписка активирована. Заполните анкету в You Found, чтобы создать объявление.'
          : 'Подписка активирована. Срок указан в профиле You Found.',
      )
    }
    if (op === 'note') v.note = String(x.note || '').slice(0, 1000)
    if (op === 'limits') v.limits = x.limits ? validLimits(x.limits) : null
    if (op === 'recheck') {
      v.status = 'rejected'
      v.reason = 'Пройдите повторную проверку'
      delete v.task
    }
    if (op === 'direct') {
      const text = str(x.text, 1000)
      if (v.managerRequest || v.browserRequest) {
        if (isAccessRequest(v)) v.accessRequestedAt ||= v.managerRequest
        v.managerReply = now
        delete v.managerRequest
        if (v.browserRequest) v.managerMessage = text
        notify(s, v, 'Ответ менеджера You Found\n\n' + text, 'manager-reply')
      } else {
        check(v.alerts, 'Сервисные уведомления отключены')
        notify(s, v, text)
      }
    }
    if (op === 'erase') {
      allowed(v !== u && v.role === 'user')
      erase(s, v)
    }
    log()
  } else if (op === 'delete') {
    allowed(u.role === 'user')
    erase(s, u)
  } else if (op === 'campaign') {
    allowed(R.marketing)
    const text = str(x.text, 1000),
      at = Math.max(now, Number(x.at) || 0),
      recipients = x.test ? [u] : audience(s, x)
    check(recipients.length, 'Нет получателей с согласием на рассылку')
    if (x.test) check(u.alerts, 'Сначала включите /on у бота')
    for (const url of [x.link, x.media])
      if (url) check(/^https:\/\/[^\s]+$/.test(url), 'Нужна HTTPS-ссылка')
    const c = {
      id: id(),
      text,
      at,
      total: recipients.length,
      sex: x.sex,
      test: !!x.test,
    }
    s.campaigns.unshift(c)
    for (const r of recipients)
      notify(s, r, text, x.test ? 'service' : 'promo', '', {
        campaign: c.id,
        at,
        link: x.link,
        label: x.label,
        media: x.media,
        type: x.type,
      })
    log()
  } else check(['read', 'activity'].includes(op))
}
function erase(s, u) {
  if (s.ratings)
    s.ratings = s.ratings.filter((r) => r.from !== u.id && r.to !== u.id)
  const removed = new Set(
    s.ads.filter((a) => a.owner === u.id).map((a) => a.id),
  )
  for (const other of s.users)
    if (other.saved) other.saved = other.saved.filter((k) => !removed.has(k))
  s.users = s.users.filter((v) => v !== u)
  s.ads = s.ads.filter((a) => a.owner !== u.id)
  for (const a of s.ads)
    if (a.excludedIds)
      a.excludedIds = a.excludedIds.filter((item) => item.key !== u.id)
  s.threads = s.threads.filter((t) => ![t.from, t.to].includes(u.id))
  s.jobs = s.jobs.filter((j) => j.uid !== u.uid)
}
export function snapshot(s, u, web) {
  const R = rights(u),
    now = Date.now(),
    mine = s.ads.filter((a) => a.owner === u.id)
  // The aggregate is public. Individual votes only go back to the voter.
  const totals = new Map(),
    myVotes = new Map()
  const banned = new Set(s.users.filter((p) => p.banned).map((p) => p.id))
  for (const { from, to, score } of s.ratings || []) {
    if (banned.has(from)) continue
    const stat = totals.get(to) || { sum: 0, count: 0 }
    stat.sum += score
    stat.count++
    totals.set(to, stat)
    if (from === u.id) myVotes.set(to, score)
  }
  function rating(key) {
    const row = totals.get(key)
    return row?.count >= 3
      ? { score: Math.round((10 * row.sum) / row.count) / 10, count: row.count }
      : null
  }
  const member = (p) => ({ ...publicUser(p), rating: rating(p.id) })
  const peers = dialoguePeers(s, u.id)
  const ads = s.ads
    .filter((a) => a.owner === u.id || visible(s, u, a, peers))
    .map(
      ({
        views,
        amount,
        currency,
        excluded,
        excludedIds,
        hideFromDialogues,
        ...a
      }) => ({
        ...a,
        author: member(by(s, a.owner)),
        ...(a.owner === u.id
          ? {
              excluded: excluded || [],
              hideFromDialogues: hideFromDialogues === true,
              views: views.length,
              replies: s.threads.filter((t) => t.ad === a.id).length,
            }
          : {}),
      }),
    )
    .sort((a, b) => b.bump - a.bump)
  const threads = s.threads
    .filter((t) => [t.from, t.to].includes(u.id))
    .flatMap((t) => {
      const p = by(s, t.from === u.id ? t.to : t.from)
      return connected(u, p)
        ? [{ ...t, peer: member(p), myScore: myVotes.get(p.id) }]
        : []
    })
    .sort((a, b) => b.messages.at(-1).at - a.messages.at(-1).at)
  ensurePaymentCode(s, u)
  const {
    note, challenge, staffProfile, invitedBy, saved,
    referralVerifiedAt, referralPaymentAt, referralRewardAt, ...me
  } = u
  me.rating = rating(u.id)
  const available = new Set(
    ads.filter((a) => a.owner !== u.id).map((a) => a.id),
  )
  me.saved = (saved || []).filter((key) => available.has(key))
  me.profileVerified = videoVerified(u)
  me.needsPhoto = u.sex === 'w' && !u.photo && !u.illustratedDemo
  me.legacyPending = u.status === 'pending' && !u.photo && !u.illustratedDemo
  if (staffAccess(u)) {
    if (staffProfile) Object.assign(me, staffProfile)
  }
  const options = baseOptions(s.settings, u.sex)
  const admin = {}
  if (R.manage)
    admin.totals = {
      ads: s.ads.filter(published).length,
      replies: s.threads.length,
    }
  if (R.users)
    admin.users = s.users.map(
      ({
        guide,
        challenge,
        draft,
        staffProfile,
        saved,
        savedMatchmaker,
        managerMessage,
        blocked,
        task,
        invitedBy,
        refCode,
        referralVerifiedAt,
        referralPaymentAt,
        referralRewardAt,
        ...p
      }) => ({
        ...p,
        ads: s.ads.filter((a) => a.owner === p.id).length,
        chats: s.threads.filter((t) => [t.from, t.to].includes(p.id)).length,
        reports: s.reports.filter((r) => r.owner === p.id).length,
      }),
    )
  if (R.review) {
    admin.accessRequests = s.users
      .filter((p) => p !== u && isAccessRequest(p))
      .map((p) => ({
        id: p.id,
        name: p.name || '',
        sex: p.sex,
        ...(R.manage ? { options: baseOptions(s.settings, p.sex) } : {}),
        paymentCode: ensurePaymentCode(s, p),
        at: accessRequestAt(p),
        fromWeb: p.browserRequest === true,
        ...reviewContact(p),
      }))
      .sort((a, b) => a.at - b.at)
    admin.profiles = s.users
      .filter((p) => p.status === 'pending' && p !== u)
      .map((p) => ({ ...publicUser(p), revision: p.revision, task: p.task, ...reviewContact(p) }))
    admin.ads = s.ads
      .filter((a) => a.owner !== u.id)
      .map(
        ({
          views,
          amount,
          currency,
          excluded,
          excludedIds,
          hideFromDialogues,
          ...a
        }) => ({
          ...a,
          author: member(by(s, a.owner)),
        }),
      )
    admin.reports = s.reports.map(({ threadId, ...r }) => ({
      ...r,
      chat: !!threadId,
      canReview:
        !!threadId &&
        ![r.from, r.owner].includes(u.id) &&
        !!reportThread(s, { ...r, threadId }),
    }))
  }
  if (R.manage) {
    admin.settings = s.settings
    admin.audit = s.audit.slice(0, 500)
  }
  if (R.finance) admin.orders = s.orders.map(({ url, ...o }) => o)
  if (R.marketing) {
    admin.codes = s.codes.map((c) => ({
      ...c,
      used: s.orders.filter((o) => o.code === c.code && o.status === 'paid')
        .length,
    }))
    admin.campaigns = s.campaigns.map((c) => ({
      ...c,
      sent: s.jobs.filter((j) => j.campaign === c.id && j.status === 'sent')
        .length,
      failed: s.jobs.filter((j) => j.campaign === c.id && j.status === 'failed')
        .length,
    }))
    admin.audience = s.users
      .filter((p) => p.promo && !p.banned && !p.uid.startsWith('web-'))
      .map((p) => ({
        sex: p.sex,
        country: p.country,
        city: p.city,
        last: p.last,
        base: p.base,
        premium: p.premium,
      }))
  }
  return {
    me,
    ratingBreakdown: me.rating
      ? (s.ratings || []).reduce(
          (counts, row) => {
            if (
              row.to === u.id &&
              Number.isInteger(row.score) &&
              row.score >= 1 &&
              row.score <= 5
            )
              counts[row.score]++
            return counts
          },
          [0, 0, 0, 0, 0, 0],
        )
      : null,
    entryStep: entryStep(u),
    basePrice: options[0].price,
    baseOptions: options,
    womenPrice: baseOptions(s.settings, 'w')[0].price,
    manager: subscriptionSupport(s),
    premiumPrice:
      Math.round(s.settings.premium * (100 - s.settings.discount)) / 100,
    conciergeContact: s.conciergeContact || 'YouFoundsupport',
    activeListings: Math.min(mine.filter(published).length, limits(s, u)[1]),
    partners: active(u) || R.marketing ? s.partners || [] : [],
    referrals: active(u) ? referralCount(s, u) : 0,
    referralReward: {
      target: referralTarget,
      days: referralDays,
      earned: Boolean(referralRewardAt),
    },
    paymentReviewPending: s.orders.some(
      (o) => o.uid === u.uid && o.status === 'paid' && o.review === 'pending',
    ),
    access: active(u),
    staffAccess: staffAccess(u),
    staffProfileReady: staffAccess(u) && profileReady(u),
    ads,
    threads,
    admin,
    rights: R,
    limits: limits(s, u),
    used: s.threads.filter((t) => t.from === u.id && t.created > now - day)
      .length,
    blocked: s.users
      .filter((p) => u.blocked.includes(p.id))
      .map((p) => ({ id: p.id, name: p.name })),
    paymentHistory: s.orders
      .filter((o) => o.uid === u.uid && ['paid', 'refunded'].includes(o.status))
      .map(({ plan, created, status, review }) => ({
        plan,
        created,
        status,
        review,
      }))
      .sort((a, b) => b.created - a.created),
    billing: web
      ? { ...s.settings, orders: s.orders.filter((o) => o.uid === u.uid) }
      : null,
  }
}
export function order(s, u, x) {
  const now = Date.now(),
    plan = x.plan,
    code = String(x.code || '')
      .trim()
      .toUpperCase()
  check(!trialCodes.includes(code) && !s.codes.some((c) => c.womenTrial && c.code === code),
    'Введите этот промокод на странице оплаты')
  check(!staffAccess(u), 'Служебный доступ не требует подписки')
  check(
    !u.firstEntry && u.status === 'approved' && !u.banned,
    'Оплата доступна после одобрения анкеты модератором',
  )
  check(!u.managed, 'Свяжитесь с менеджером для оформления подписки')
  check(['base', 'premium'].includes(plan))
  check(
    plan === 'base' ? u.sex === 'm' : active(u),
    'Сначала активируйте основной доступ',
  )
  const old = s.orders.find(
    (o) =>
      o.uid === u.uid &&
      o.plan === plan &&
      (['new', 'pending', 'hold'].includes(o.status) ||
        (o.status === 'paid' && o.review === 'pending')),
  )
  if (old) return old
  const c = s.codes.find((c) => c.code === code),
    used = s.orders.filter(
      (o) =>
        o.code === code &&
        ['paid', 'new', 'pending', 'hold'].includes(o.status),
    )
  if (code)
    check(
      c?.enabled &&
        c.until > now &&
        (!c.sex || c.sex === u.sex) &&
        (!c.uid || c.uid === u.uid) &&
        (!c.plan || c.plan === plan) &&
        (!c.newOnly || now - u.created < 7 * day) &&
        used.length < c.max &&
        !used.some((o) => o.uid === u.uid),
      'Промокод недоступен',
    )
  const amount = Math.max(
    0,
    Math.round(
      s.settings[plan] *
        (100 - Math.max(s.settings.discount, c?.percent || 0)) -
        (c?.fixed || 0) * 100,
    ) / 100,
  )
  const o = {
    id: id().replaceAll('-', ''),
    uid: u.uid,
    plan,
    code,
    amount,
    days: 30 + (c?.days || 0),
    created: now,
    status: 'new',
  }
  s.orders.unshift(o)
  if (!amount) settle(s, o)
  return o
}
// A provider-confirmed payment and an administrator's access grant are separate.
export function settle(s, o) {
  if (o.paid) return
  o.status = 'paid'
  o.paid = Date.now()
  o.review = 'pending'
  for (const recipient of s.users.filter(staffAccess))
    notify(
      s,
      recipient,
      (o.amount ? 'Платёж подтверждён' : 'Заявка на доступ по промокоду') +
        ' · счёт ' +
        o.id +
        '. Проверьте и выдайте доступ: Управление → Финансы.',
      paymentReviewNotice,
      paymentReviewNotice + ':' + o.id + ':' + recipient.id,
    )
  const buyer = s.users.find((p) => p.uid === o.uid)
  if (o.amount > 0) awardInviter(s, buyer, o.paid)
  notify(
    s,
    buyer,
    o.amount
      ? 'Оплата подтверждена. Администратор проверит платёж и выдаст доступ.'
      : 'Заявка принята. Доступ выдаст администратор.',
  )
}
export function refund(s, o) {
  if (o.status !== 'paid') return
  const buyer = s.users.find((p) => p.uid === o.uid)
  // Older paid orders did not have a review state and were activated immediately.
  if (buyer && o.review !== 'pending')
    buyer[o.plan] = Math.max(0, buyer[o.plan] - o.days * day)
  o.status = 'refunded'
  if (o.review === 'pending') o.review = 'cancelled'
}

// Keep Telegram's signed payload intact; the server always verifies it.
export function miniInitData(sdkData, fragment) {
  return (
    sdkData ||
    new URLSearchParams(fragment.replace(/^#/, '')).get('tgWebAppData') ||
    ''
  )
}
