import { recordEvent, clientIP } from './activity.mjs'
import { randomBytes, createHash, verify, createPublicKey } from 'node:crypto'
import { person } from './dist/core.js'
const { ORIGIN, TG_CLIENT_SECRET, BOT_TOKEN, MERCHANT, PAY_KEY } = process.env
const client_id = BOT_TOKEN.split(':')[0],
  issuer = 'https://oauth.telegram.org'

// Resolve only known public hosts. Never build a callback URL from arbitrary headers.
export function siteOrigin(req) {
  const host = req.headers.host?.toLowerCase().replace(/:443$/, '')
  if (host === 'youfound.in') return 'https://youfound.in'
  if (host === 'youchoose-club.onrender.com')
    return 'https://youchoose-club.onrender.com'
  return ORIGIN
}
const random = () => randomBytes(32).toString('base64url')
const digest = (s) => createHash('sha256').update(s).digest('base64url')
const flows = new Map()
const sessionToken = (req) => {
  const sid = cookie(req, 'sid')
  return /^[A-Za-z0-9_-]{43}$/.test(sid || '') ? digest(sid) : null
}
export const cookie = (req, k) =>
  req.headers.cookie
    ?.split(/; */)
    .find((v) => v.startsWith('__Host-' + k + '='))
    ?.split('=')[1]
export function set(res, k, v, age) {
  res.appendHeader(
    'Set-Cookie',
    '__Host-' +
      k +
      '=' +
      v +
      '; Max-Age=' +
      age +
      '; Secure; HttpOnly; SameSite=Lax; Path=/',
  )
}
export function ensure(ok, message = 'Ошибка авторизации', status = 401) {
  if (!ok) throw Object.assign(Error(message), { status })
}
const redirect = (res, url) => {
  res.writeHead(303, { Location: url })
  res.end()
}
setInterval(() => {
  for (const [k, v] of flows) if (v.until < Date.now()) flows.delete(k)
}, 60000).unref()
export function sameOrigin(req) {
  ensure(
    req.headers.origin === siteOrigin(req) &&
      req.headers['content-type'] === 'application/json',
  )
}
export async function webUser(req, tx) {
  sameOrigin(req)
  const token = sessionToken(req)
  ensure(token)
  const { rows: [s] } = await tx.query(
    'SELECT person_id, telegram_uid, username, account_only FROM yf_telegram_sessions WHERE token=$1 AND expires>now()',
    [token],
  )
  ensure(s)
  return {
    id: s.telegram_uid,
    username: s.username,
    ...(s.account_only ? { personId: s.person_id } : { telegramPersonId: s.person_id }),
  }
}
export async function identity(jwt, keys) {
  const parts = jwt.split('.')
  ensure(parts.length === 3)
  const [h, p] = parts
    .slice(0, 2)
    .map((s) => JSON.parse(Buffer.from(s, 'base64url')))
  const k = keys.find((k) => k.kid === h.kid)
  ensure(
    k &&
      (!k.alg || k.alg === h.alg) &&
      ((h.alg === 'RS256' && k.kty === 'RSA') ||
        (h.alg === 'EdDSA' && k.crv === 'Ed25519') ||
        (h.alg === 'ES256' && k.crv === 'P-256') ||
        (h.alg === 'ES256K' && k.crv === 'secp256k1')),
  )
  ensure(
    verify(
      h.alg === 'EdDSA' ? null : 'sha256',
      Buffer.from(parts.slice(0, 2).join('.')),
      {
        key: createPublicKey({ key: k, format: 'jwk' }),
        dsaEncoding: 'ieee-p1363',
      },
      Buffer.from(parts[2], 'base64url'),
    ),
  )
  const now = Date.now() / 1000,
    id = Number(p.id)
  ensure(
    p.iss === issuer &&
      String(p.aud) === client_id &&
      p.exp > now &&
      p.iat <= now + 60 &&
      p.iat > now - 900 &&
      p.sub &&
      Number.isSafeInteger(id) &&
      id > 0,
  )
  return { id, username: p.preferred_username }
}
export async function login(req, res, url, tx) {
  const redirect_uri = siteOrigin(req) + '/callback'
  if (url.pathname === '/login') {
    ensure(
      BOT_TOKEN && TG_CLIENT_SECRET && ORIGIN?.startsWith('https://'),
      'Вход через Telegram пока не настроен',
      503,
    )
    const state = random(),
      code_verifier = random()
    flows.set(state, {
      redirect_uri,
      code_verifier,
      until: Date.now() + 600000,
      destination:
        url.searchParams.get('return') === 'subscribe'
          ? '/subscribe'
          : url.searchParams.get('return') === 'create'
            ? '/?create=1'
            : '/',
    })
    set(res, 'state', state, 600)
    return redirect(
      res,
      issuer +
        '/auth?' +
        new URLSearchParams({
          client_id,
          redirect_uri,
          response_type: 'code',
          scope: 'openid profile',
          state,
          code_challenge: digest(code_verifier),
          code_challenge_method: 'S256',
        }),
    )
  }
  const state = url.searchParams.get('state'),
    code = url.searchParams.get('code'),
    f = flows.get(state)
  ensure(
    f &&
      f.redirect_uri === redirect_uri &&
      f.until > Date.now() &&
      cookie(req, 'state') === state &&
      code,
  )
  flows.delete(state)
  const token = await fetch(issuer + '/token', {
    method: 'POST',
    headers: {
      Authorization:
        'Basic ' +
        Buffer.from(client_id + ':' + TG_CLIENT_SECRET).toString('base64'),
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri,
      client_id,
      code_verifier: f.code_verifier,
    }),
    signal: AbortSignal.timeout(10000),
  })
  ensure(token.ok)
  const { id_token } = await token.json()
  const { keys } = await (
    await fetch(issuer + '/.well-known/jwks.json', {
      signal: AbortSignal.timeout(10000),
    })
  ).json()
  await telegramSession(req, res, tx, await identity(id_token, keys))
  redirect(res, f.destination)
}
export async function telegramSession(req, res, tx, user) {
  const sid = random()
  const uid = String(user.id)
  const seconds = await tx(async (s, db) => {
    const accountOnly = !!user.personId
    const u = accountOnly
      ? s.users.find((p) => p.id === user.personId && p.uid === uid)
      : person(s, uid)
    ensure(u && !u.banned && (!accountOnly || u.role === 'user'))
    if (!accountOnly && Object.hasOwn(user, 'username')) {
      if (user.username) u.username = user.username
      else delete u.username
    }
    await recordEvent(db, uid, 'web', 'signin', {ip:clientIP(req)})
    // Preserve the shorter limit for staff. Ordinary member sessions last a day.
    const age = u.role !== 'user' || (process.env.ADMIN_IDS || '').split(',').includes(uid) ? 3600 : 86400
    await db.query('DELETE FROM yf_telegram_sessions WHERE expires<=now() OR token=$1', [sessionToken(req)])
    await db.query(
      "INSERT INTO yf_telegram_sessions(token,person_id,telegram_uid,username,account_only,expires) VALUES($1,$2,$3,$4,$5,now()+($6::integer * interval '1 second'))",
      [digest(sid), u.id, uid, user.username ?? null, accountOnly, age],
    )
    return age
  })
  set(res, 'sid', sid, seconds)
  set(res, 'browser', '', 0)
}
export async function logout(req, res, tx) {
  const token = sessionToken(req)
  if (token) await tx.query('DELETE FROM yf_telegram_sessions WHERE token=$1', [token])
  set(res, 'sid', '', 0)
  res.end('{}')
}

export async function provider(method, payload) {
  const body = JSON.stringify(payload)
  const sign = createHash('md5')
    .update(Buffer.from(body).toString('base64') + PAY_KEY)
    .digest('hex')
  const r = await fetch('https://api.cryptomus.com/v1/payment' + method, {
    method: 'POST',
    headers: { merchant: MERCHANT, sign, 'Content-Type': 'application/json' },
    body,
    signal: AbortSignal.timeout(10000),
    redirect: 'error',
  })
  const data = await r.json()
  ensure(
    r.ok && data.state === 0 && data.result,
    'Платёжный сервис временно недоступен',
    503,
  )
  return data.result
}
