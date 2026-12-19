import { recordEvent, clientIP } from './activity.mjs'
import {
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
  createHash,
} from 'node:crypto'
import { redeemCode } from './login-code.mjs'
import { promisify } from 'node:util'
import { person, attachReferral } from './dist/core.js'
import { cookie, ensure, set, sameOrigin, telegramSession } from './web.mjs'

const derive = promisify(scrypt)
const seconds = 14 * 86400
const digest = (s) => createHash('sha256').update(s).digest('hex')
const attempts = new Map()
let busy = 0

function limit(key, ceiling) {
  const now = Date.now()
  const bucket = attempts.get(key)
  if (!bucket || bucket.until <= now) {
    attempts.set(key, { count: 1, until: now + 600000 })
  } else {
    ensure(
      ++bucket.count <= ceiling,
      'Слишком много попыток. Попробуйте через 10 минут.',
      429,
    )
  }
}
setInterval(() => {
  for (const [k, v] of attempts) if (v.until <= Date.now()) attempts.delete(k)
}, 60000).unref()

async function passwordHash(secret, salt) {
  ensure(busy < 2, 'Сервис занят. Повторите вход через несколько секунд.', 429)
  busy++
  try {
    return await derive(secret, salt, 32, {
      N: 32768,
      r: 8,
      p: 3,
      maxmem: 48 * 1024 * 1024,
    })
  } finally {
    busy--
  }
}
const token = (req) => digest(cookie(req, 'browser') || '')
export async function account(req, tx) {
  sameOrigin(req)
  ensure(cookie(req, 'browser'))
  return tx(async (s, db) => {
    const {
      rows: [row],
    } = await db.query(
      'SELECT person_id FROM yf_sessions WHERE token=$1 AND expires>now()',
      [token(req)],
    )
    const u = row && s.users.find((p) => p.id === row.person_id)
    ensure(u && u.role === 'user')
    return { id: u.uid, personId: u.id }
  })
}
export async function endAccount(req, res, tx) {
  if (cookie(req, 'browser'))
    await tx((s, db) =>
      db.query('DELETE FROM yf_sessions WHERE token=$1', [token(req)]),
    )
  set(res, 'browser', '', 0)
}

export async function credentials(req, res, tx, x, tgUid) {
  const fromMini = !!tgUid
  if (!fromMini) sameOrigin(req)
  const create = x.op === 'signup' || x.op === 'webSetup'
  ensure(
    fromMini
      ? ['webSetup', 'webConnect'].includes(x.op)
      : ['signup', 'signin'].includes(x.op),
    'Неизвестное действие',
    400,
  )
  const login = typeof x.login === 'string' ? x.login.trim().toLowerCase() : ''
  ensure(
    /^[a-z0-9][a-z0-9_.-]{3,31}$/.test(login) ||
      (login.length <= 254 &&
        /^[a-z0-9_+.-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(login)),

    'Введите email или логин от 4 до 32 символов латиницей.',
    400,
  )
  ensure(
    typeof x.password === 'string' &&
      x.password.trim().length >= 10 &&
      x.password.length <= 128,
    'Пароль должен содержать от 10 до 128 символов.',
    400,
  )
  if (create || fromMini)
    ensure(x.consent === true, 'Подтвердите согласие', 400)
  const source = req.headers['cf-connecting-ip'] || req.socket.remoteAddress
  limit('total', 500)
  limit('source:' + source, 70)
  limit('name:' + login, 12)
  if (x.op === 'signup') limit('register:' + source, 15)
  const found =
    !create &&
    (await tx(
      async (s, db) =>
        (await db.query('SELECT * FROM yf_accounts WHERE login=$1', [login]))
          .rows[0],
    ))
  const salt = found?.salt || randomBytes(16).toString('hex')
  const hash = await passwordHash(x.password, salt)
  const invalid = 'Неверный логин или пароль'
  if (!create)
    ensure(
      found && timingSafeEqual(hash, Buffer.from(found.verifier, 'hex')),
      invalid,
      401,
    )
  const sid = randomBytes(32).toString('base64url')
  await tx(async (s, db) => {
    const tg = fromMini && s.users.find((p) => p.uid === tgUid)
    if (fromMini)
      ensure(
        tg &&
          !tg.banned &&
          tg.role === 'user' &&
          !process.env.ADMIN_IDS.split(',').includes(tgUid),
        'Привязка недоступна',
        403,
      )
    let u
    if (create) {
      const uid = 'web-' + randomUUID()
      if (!tg && typeof x.ref === 'string')
        attachReferral(s, uid, '/start ref_' + x.ref)
      u = tg || person(s, uid)
      const result = await db.query(
        'INSERT INTO yf_accounts(person_id,login,salt,verifier) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING person_id',
        [u.id, login, salt, hash.toString('hex')],
      )
      ensure(
        result.rows.length,
        'Логин уже занят или вход для этого профиля уже настроен.',
        409,
      )
      u.webAccess = true
      if (!tg) u.adultAt = Date.now()
    } else {
      u = s.users.find((p) => p.id === found.person_id)
      ensure(u && u.role === 'user' && !u.banned, invalid, 401)
      if (fromMini) {
        // Only a new, empty Telegram shell can be replaced. Keep the web profile ID.
        ensure(
          u.uid.startsWith('web-') &&
            tg.status === 'new' &&
            !tg.webAccess &&
            !tg.sex &&
            !tg.name &&
            !tg.firstEntry &&
            !tg.draft &&
            !tg.revision &&
            !tg.base &&
            !tg.premium &&
            !tg.photo &&
            !tg.blocked.length &&
            !s.orders.some((o) => o.uid === tgUid) &&
            !s.ads.some((a) => a.owner === tg.id) &&
            !s.threads.some((t) => t.from === tg.id || t.to === tg.id) &&
            !s.users.some((p) => p.invitedBy === tg.id),
          'Уже есть профиль. Объединение двух анкет недоступно.',
          409,
        )
        for (const row of [...s.orders, ...s.codes])
          if (row.uid === u.uid) row.uid = tgUid
        await db.query('UPDATE yf_events SET uid=$1 WHERE uid=$2', [tgUid, u.uid])
        u.uid = tgUid
        u.alerts = tg.alerts
        u.promo = tg.promo
        if (u.guide && tg.guide) {
          u.guide.closed ||= tg.guide.closed
        }
        if (tg.username) u.username = tg.username
        s.users = s.users.filter((p) => p.id !== tg.id)
      }
    }
    await recordEvent(db, u.uid, fromMini ? 'mini' : 'web', fromMini ? 'link' : create ? 'signup' : 'signin', {ip:clientIP(req)})
    if (!fromMini) {
      await saveSession(req, db, u, sid)
    }
  })
  if (!fromMini) sessionCookies(res, sid)
  return { ok: true }
}

async function saveSession(req, db, u, sid) {
  await db.query('DELETE FROM yf_sessions WHERE expires<=now() OR token=$1', [
    token(req),
  ])
  await db.query(
    "INSERT INTO yf_sessions(token,person_id,expires) VALUES($1,$2,now()+interval '14 days')",
    [digest(sid), u.id],
  )
}
function sessionCookies(res, sid) {
  set(res, 'sid', '', 0)
  set(res, 'browser', sid, seconds)
}

export async function telegramCode(req, res, tx, x) {
  sameOrigin(req)
  limit(
    'code:' + (req.headers['cf-connecting-ip'] || req.socket.remoteAddress),
    40,
  )
  const uid = redeemCode(x.code)
  ensure(
    uid && !process.env.ADMIN_IDS.split(',').includes(uid),
    'Неверный код или истекли 5 минут. Запросите новый код в боте.',
  )
  const personId = await tx((s) => {
    const u = person(s, uid)
    ensure(!u.banned && u.role === 'user', 'Вход недоступен', 403)
    return u.id
  })
  await telegramSession(req, res, tx, { id: uid, personId })
  return { ok: true }
}

// Use opaque subjects, never a provider's email. No password can match an external-only login.
export async function socialSession(req, res, tx, provider, subject) {
  const login = provider + ':' + digest(subject)
  const sid = randomBytes(32).toString('base64url')
  await tx(async (s, db) => {
    const found = (
      await db.query('SELECT person_id FROM yf_accounts WHERE login=$1', [
        login,
      ])
    ).rows[0]
    let u
    if (found) u = s.users.find((v) => v.id === found.person_id)
    else {
      u = person(s, 'web-' + randomUUID())
      await db.query(
        'INSERT INTO yf_accounts(person_id,login,salt,verifier) VALUES($1,$2,$3,$4)',
        [u.id, login, '', ''],
      )
      u.webAccess = true
    }
    ensure(u && !u.banned && u.role === 'user', 'Вход недоступен', 403)
    await recordEvent(db, u.uid, 'web', found ? 'signin' : 'signup', {ip:clientIP(req)})
    await saveSession(req, db, u, sid)
  })
  sessionCookies(res, sid)
}
