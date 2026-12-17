import { randomBytes, createHash, createPublicKey, verify } from 'node:crypto'
import { cookie, set, ensure, siteOrigin } from './web.mjs'
import { socialSession } from './accounts.mjs'

const options = {
  google: {
    issuer: 'https://accounts.google.com',
    auth: 'https://accounts.google.com/o/oauth2/v2/auth',
    keys: 'https://www.googleapis.com/oauth2/v3/certs',
    token: 'https://oauth2.googleapis.com/token',
    client: process.env.GOOGLE_CLIENT_ID,
    secret: process.env.GOOGLE_CLIENT_SECRET,
  },
  apple: {
    issuer: 'https://appleid.apple.com',
    auth: 'https://appleid.apple.com/auth/authorize',
    keys: 'https://appleid.apple.com/auth/keys',
    token: 'https://appleid.apple.com/auth/token',
    client: process.env.APPLE_CLIENT_ID,
    secret: process.env.APPLE_CLIENT_SECRET,
  },
}
export const socialOptions = Object.keys(options)
  .filter((k) => options[k].client && options[k].secret)
  .join(' ')
const rand = () => randomBytes(32).toString('base64url')
const digest = (s) => createHash('sha256').update(s).digest('base64url')
const pending = new Map()
setInterval(() => {
  for (const [k, v] of pending) if (v.until < Date.now()) pending.delete(k)
}, 60000).unref()
function redirect(res, url) {
  res.writeHead(303, { Location: url })
  res.end()
}
async function request(url, body) {
  const r = await fetch(url, {
    method: body ? 'POST' : 'GET',
    body,
    signal: AbortSignal.timeout(10000),
    redirect: 'error',
  })
  ensure(r.ok)
  return r.json()
}
export async function social(req, res, url, tx) {
  const [, , name, callback] = url.pathname.split('/')
  const opt = options[name]
  ensure(opt?.client && opt.secret, 'Этот способ входа пока недоступен', 503)
  const redirect_uri = siteOrigin(req) + '/auth/' + name + '/callback'
  const cookieKey = 'social-' + name
  if (!callback) {
    ensure(pending.size < 5000, 'Повторите вход позже', 429)
    const state = rand(),
      key = rand(),
      nonce = rand(),
      verifier = rand()
    pending.set(state, {
      redirect_uri,
      name,
      key,
      nonce,
      verifier,
      until: Date.now() + 600000,
    })
    set(res, cookieKey, key, 600)
    const fields = {
      client_id: opt.client,
      redirect_uri,
      response_type: 'code',
      state,
      nonce,
    }
    // Apple supports a top-level GET callback when no name or email scopes are requested.
    if (name === 'google')
      Object.assign(fields, {
        scope: 'openid',
        code_challenge: digest(verifier),
        code_challenge_method: 'S256',
      })
    else fields.response_mode = 'query'
    return redirect(res, opt.auth + '?' + new URLSearchParams(fields))
  }
  try {
    const code = url.searchParams.get('code'),
      state = url.searchParams.get('state')
    const flow = pending.get(state)
    ensure(
      flow &&
        flow.name === name &&
        flow.redirect_uri === redirect_uri &&
        flow.until > Date.now() &&
        cookie(req, cookieKey) === flow.key,
    )
    pending.delete(state)
    set(res, cookieKey, '', 0)
    ensure(code)
    const body = new URLSearchParams({
      client_id: opt.client,
      client_secret: opt.secret,
      code,
      redirect_uri,
      grant_type: 'authorization_code',
    })
    if (name === 'google') body.set('code_verifier', flow.verifier)
    const { id_token } = await request(opt.token, body)
    const parts = id_token.split('.')
    ensure(parts.length === 3)
    const parse = (i) => JSON.parse(Buffer.from(parts[i], 'base64url'))
    const h = parse(0)
    ensure(h.alg === 'RS256' && typeof h.kid === 'string')
    const { keys } = await request(opt.keys)
    const jwk = keys.find(
      (k) =>
        k.kid === h.kid &&
        k.kty === 'RSA' &&
        (!k.use || k.use === 'sig') &&
        (!k.alg || k.alg === 'RS256'),
    )
    ensure(
      jwk &&
        verify(
          'RSA-SHA256',
          Buffer.from(parts[0] + '.' + parts[1]),
          createPublicKey({ key: jwk, format: 'jwk' }),
          Buffer.from(parts[2], 'base64url'),
        ),
    )
    const p = parse(1),
      now = Date.now() / 1000
    ensure(
      p.iss === opt.issuer &&
        p.aud === opt.client &&
        (!p.azp || p.azp === opt.client) &&
        p.nonce === flow.nonce &&
        p.exp > now &&
        p.iat <= now + 60 &&
        p.iat > now - 900 &&
        typeof p.sub === 'string' &&
        p.sub.length > 0,
    )
    await socialSession(req, res, tx, name, p.sub)
    return redirect(res, '/')
  } catch {
    return redirect(res, '/?auth_error=1')
  }
}
