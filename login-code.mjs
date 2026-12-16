import { randomBytes, createHash } from 'node:crypto'

// Only the private bot chat receives the plaintext. No login links or account IDs in URLs.
const codes = new Map()
const digest = (value) => createHash('sha256').update(value).digest('hex')
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function prune(now) {
  for (const [k, v] of codes) if (now >= v.until) codes.delete(k)
}
setInterval(() => prune(Date.now()), 60000).unref()
export function issueCode(uid, now = Date.now()) {
  prune(now)
  for (const [k, v] of codes) if (v.uid === uid) codes.delete(k)
  if (codes.size >= 10000) throw Error('Login temporarily unavailable')
  const code = Array.from(randomBytes(12), (v) => alphabet[v & 31]).join('')
  codes.set(digest(code), { uid, until: now + 300000 })
  return code
}
export function redeemCode(value, now = Date.now()) {
  if (typeof value !== 'string' || value.length > 48) return
  const key = digest(value.replace(/[\s-]/g, '').toUpperCase())
  const entry = codes.get(key)
  codes.delete(key)
  if (entry && entry.until > now) return entry.uid
}
