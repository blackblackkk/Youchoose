import { PGlite } from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import { fresh, person, day } from './dist/core.js'
import {
  activityPage,
  appAction,
  clientIP,
  expireIPs,
  ipLabel,
  recordEvent,
  setupActivity,
} from './activity.mjs'

const req = {
  headers: { 'cf-connecting-ip': '5.18.1.1', 'x-forwarded-for': '4.3.2.1' },
  socket: { remoteAddress: '::ffff:127.0.0.1' },
}
assert.equal(clientIP(req, true), '5.18.1.1')
assert.equal(clientIP(req, false), '127.0.0.1')
req.headers['cf-connecting-ip'] = 'bad, 8.8.8.8'
assert.equal(clientIP(req, true), null)
assert.match(ipLabel('5.18.1.1'), /Россия, Санкт-Петербург/)
assert.match(ipLabel('2001:4860:4860::8888'), /Канада, Montreal/)
assert(!appAction({ op: 'activity' }))
assert(!appAction({ op: 'read', screen: 'password' }))
const db = new PGlite()
await setupActivity(db)
await setupActivity(db)
const s = fresh(),
  actor = Object.assign(person(s, '100'), { role: 'admin' })
const read = (x = {}) => activityPage(db, s, actor, x)
for (const role of ['mod', 'user', 'support', 'marketing', 'finance'])
  await assert.rejects(activityPage(db, s, { ...actor, role }, {}))
await assert.rejects(activityPage(db, s, { ...actor, banned: true }, {}))
await recordEvent(db, '300', 'web', 'signin', {
  ip: '5.18.1.1',
  at: Date.now() - day * 31,
})
await recordEvent(db, '301', 'mini', 'open', { ip: '5.18.1.1' })
for (let i = 0; i < 34; i++)
  await recordEvent(db, '301', 'bot', 'start', { key: 's' + i })
const first = await read()
assert.equal(first.total, 34)
assert.equal(first.items.length, 30)
const rest = await read({ before: first.next })
assert.equal(rest.items.length, 4)
assert.equal(rest.items.at(-1).repeat, false)
assert.equal(rest.next, '')
assert.equal((await read({ mode: 'logins', q: '5.18.' })).total, 2)
await expireIPs(db)
assert.equal((await read({ mode: 'logins', q: '5.18.' })).total, 1)
assert.equal((await read({ mode: 'all', uid: '300' })).items[0].address, '')
assert.equal(
  (await read({ mode: 'all', source: 'mini', days: 1 })).items[0].address,
  ipLabel('5.18.1.1'),
)
await db.close()
console.log('Activity: roles, paging, IP trust, location and expiration passed')
