import { avatarRecipe } from './avatar.js'

export const day = 86400000,
  formats = ['Разовые встречи', 'Содержание'],
  roles = {
    owner: 'Владелец',
    admin: 'Администратор',
    mod: 'Модератор',
    support: 'Поддержка',
    marketing: 'Маркетолог',
    finance: 'Финансы',
    user: 'Участник',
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
      base: 50,
      premium: 50,
      discount: 0,
      w: [5, 1, 3, 14, 72],
      m: [15, 3, 10, 30, 48],
      plus: [0, 10, 50, 60, 6],
    },
  }
}
export function person(s, uid) {
  let u = s.users.find((v) => v.uid === uid)
  if (!u) {
    u = {
      uid,
      id: id(),
      role: 'user',
      status: 'new',
      created: Date.now(),
      base: 0,
      premium: 0,
      saved: [],
      blocked: [],
      last: 0,
    }
    s.users.push(u)
  }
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
export const active = (u) =>
  !!u &&
  !u.banned &&
  (staffAccess(u) ||
    (u.status === 'approved' && (u.sex === 'w' || u.base > Date.now())))
const hasPremium = (u) => u.premium > Date.now()
const plus = (u) => staffAccess(u) || hasPremium(u)
function limits(s, u) {
  return u.limits || s.settings[plus(u) ? 'plus' : u.sex] || s.settings.w
}
const videoVerified = (u) => u.status === 'approved' && profileFor(u) === u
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
const visible = (s, u, a) => {
  const author = by(s, a.owner)
  if (!published(a) || !connected(u, author)) return false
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
  return s.ads
    .filter((ad) => ad.owner !== actor.id && visible(s, viewer, ad))
    .sort((a, b) => b.bump - a.bump)
    .map(
      ({
        title,
        body,
        goals,
        currency,
        amount,
        city,
        country,
        bump,
        owner,
      }) => {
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
          profileVerified,
        } = publicUser(by(s, owner))
        return {
          title,
          body,
          goals,
          currency,
          amount,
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
            profileVerified,
          },
        }
      },
    )
}
export const registrationNotice = 'staff-registration'
export const paymentReviewNotice = 'staff-payment-review'
export const isStaffNotice = (kind) =>
  [registrationNotice, paymentReviewNotice].includes(kind)
export function canNotify(u, kind) {
  if (!u || u.banned) return false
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
export function run(s, u, x, web = true) {
  const now = Date.now(),
    op = x.op,
    R = rights(u),
    v = by(s, x.id),
    a = s.ads.find((i) => i.id === x.id),
    t = s.threads.find((i) => i.id === x.id),
    L = limits(s, u)
  check(!u.banned, 'Доступ приостановлен')
  if (op === 'read' || op === 'activity') u.last = now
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
  if (op === 'saveAvatar') {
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
      u.status !== 'pending' &&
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
    const registration = u.role === 'user' && u.status === 'new' && !u.revision
    Object.assign(u, u.draft, {
      status: 'pending',
      revision: id(),
      reason: '',
      task: str(x.task, 200),
    })
    delete u.draft
    for (const m of s.users.filter((m) => rights(m).review && m !== u)) {
      if (registration && ['owner', 'admin'].includes(m.role)) {
        notify(
          s,
          m,
          'В YouChoose новый участник. Анкета ждёт видеопроверки в панели управления.',
          registrationNotice,
          registrationNotice + ':' + u.id + ':' + m.id,
        )
      } else notify(s, m, 'Новая анкета на проверку.')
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
    delete v.task
    notify(
      s,
      v,
      x.accept
        ? 'Анкета одобрена. Проверьте доступ в YouChoose.'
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
    const goals = formats.filter((g) => x.goals?.includes(g))
    check(goals.length, 'Выберите формат')
    check(
      /^[A-Z]{3}$/.test(x.currency) &&
        Intl.supportedValuesOf('currency').includes(x.currency),
      'Выберите валюту',
    )
    const ad = a || {
      owner: u.id,
      id: id(),
      created: now,
      views: [],
      bump: now,
    }
    Object.assign(ad, {
      title: str(x.title, 90),
      body: str(x.body, 1200),
      country: str(x.country, 60),
      city: str(x.city, 60),
      amount: num(x.amount, 1, 1e12),
      currency: x.currency,
      goals,
      status: 'pending',
      revision: id(),
      reason: '',
      hidden: false,
      until: a?.published && a.until > now ? a.until : now + day * L[3],
    })
    if (!a) s.ads.push(ad)
    for (const m of s.users.filter((m) => rights(m).review && m !== u))
      notify(s, m, 'Новое объявление на проверку.')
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
  } else if (['view', 'save', 'reply', 'report', 'block'].includes(op)) {
    need()
    allowed(a && visible(s, u, a))
    if (op === 'view' && !a.views.includes(u.id)) a.views.push(u.id)
    if (op === 'save')
      u.saved = u.saved.includes(a.id)
        ? u.saved.filter((k) => k !== a.id)
        : [...u.saved, a.id]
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
  } else if (['send', 'seen', 'blockChat', 'reportChat'].includes(op)) {
    need()
    allowed(t && [t.from, t.to].includes(u.id))
    const other = by(s, t.from === u.id ? t.to : t.from)
    allowed(connected(u, other))
    if (op === 'blockChat') u.blocked.push(other.id)
    if (op === 'reportChat')
      s.reports.unshift({
        id: id(),
        from: u.id,
        ad: t.ad,
        owner: other.id,
        reason: str(x.reason, 400),
        at: now,
        open: true,
      })
    if (op === 'seen')
      for (const m of t.messages) if (m.from !== u.id) m.seen = true
    if (op === 'send') {
      check(
        t.to === u.id || t.messages.some((m) => m.from === t.to),
        'Дождитесь ответа на первое сообщение',
      )
      check(
        t.messages.filter((m) => m.from === u.id && m.at > now - 60000).length <
          30,
        'Подождите минуту',
      )
      if (
        !t.messages.some(
          (m) => m.nonce === x.nonce && m.from === u.id && x.nonce,
        )
      ) {
        const text = str(x.text, 2000)
        if (!t.messages.some((m) => m.from === u.id && !m.seen))
          notify(s, other, 'Новое сообщение в YouChoose.')
        t.messages.push({ from: u.id, text, at: now, nonce: x.nonce })
      }
    }
  } else if (op === 'unblock') u.blocked = u.blocked.filter((k) => k !== x.id)
  else if (op === 'resolve') {
    allowed(R.review)
    s.reports.find((i) => i.id === x.id).open = false
    log()
  } else if (op === 'removeAd') {
    allowed(R.review && a)
    a.status = 'removed'
    log()
  } else if (op === 'settings') {
    allowed(R.manage)
    s.settings = {
      base: num(x.base),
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
      v.role = x.role
    }
    if (op === 'ban') {
      allowed(v !== u && v.role !== 'owner')
      v.banned = !v.banned
    }
    if (op === 'grant') {
      allowed(['base', 'premium'].includes(x.plan))
      v[x.plan] = Math.max(now, v[x.plan]) + num(x.days, 1, 3650) * day
    }
    if (op === 'note') v.note = String(x.note || '').slice(0, 1000)
    if (op === 'limits') v.limits = x.limits ? validLimits(x.limits) : null
    if (op === 'recheck') {
      v.status = 'rejected'
      v.reason = 'Пройдите повторную проверку'
      delete v.task
    }
    if (op === 'direct') {
      check(v.alerts, 'Сервисные уведомления отключены')
      notify(s, v, str(x.text, 1000))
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
  s.users = s.users.filter((v) => v !== u)
  s.ads = s.ads.filter((a) => a.owner !== u.id)
  s.threads = s.threads.filter((t) => ![t.from, t.to].includes(u.id))
  s.jobs = s.jobs.filter((j) => j.uid !== u.uid)
}
export function snapshot(s, u, web) {
  const R = rights(u),
    now = Date.now(),
    mine = s.ads.filter((a) => a.owner === u.id)
  const ads = s.ads
    .filter((a) => a.owner === u.id || visible(s, u, a))
    .map(({ views, ...a }) => ({
      ...a,
      author: publicUser(by(s, a.owner)),
      ...(a.owner === u.id
        ? {
            views: views.length,
            replies: s.threads.filter((t) => t.ad === a.id).length,
          }
        : {}),
    }))
    .sort((a, b) => b.bump - a.bump)
  const threads = s.threads
    .filter((t) => [t.from, t.to].includes(u.id))
    .flatMap((t) => {
      const p = by(s, t.from === u.id ? t.to : t.from)
      return connected(u, p) ? [{ ...t, peer: publicUser(p) }] : []
    })
    .sort((a, b) => b.messages.at(-1).at - a.messages.at(-1).at)
  const { note, challenge, staffProfile, ...me } = u
  if (staffAccess(u)) {
    if (staffProfile) Object.assign(me, staffProfile)
    me.profileVerified = videoVerified(u)
  }
  const admin = {}
  if (R.manage)
    admin.totals = {
      ads: s.ads.filter(published).length,
      replies: s.threads.length,
    }
  if (R.users)
    admin.users = s.users.map(
      ({ challenge, draft, staffProfile, saved, blocked, task, ...p }) => ({
        ...p,
        ads: s.ads.filter((a) => a.owner === p.id).length,
        chats: s.threads.filter((t) => [t.from, t.to].includes(p.id)).length,
        reports: s.reports.filter((r) => r.owner === p.id).length,
      }),
    )
  if (R.review) {
    admin.profiles = s.users
      .filter((p) => p.status === 'pending' && p !== u)
      .map((p) => ({ ...publicUser(p), revision: p.revision, task: p.task }))
    admin.ads = s.ads
      .filter((a) => a.owner !== u.id)
      .map(({ views, ...a }) => ({ ...a, author: publicUser(by(s, a.owner)) }))
    admin.reports = s.reports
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
      .filter((p) => p.promo && !p.banned)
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
  check(!staffAccess(u), 'Служебный доступ не требует подписки')
  check(
    u.status === 'approved' && !u.banned,
    'Оплата доступна после одобрения анкеты модератором',
  )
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
