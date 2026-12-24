import assert from 'node:assert/strict'
import { attachReferral, day, fresh, person, refund, run, settle, snapshot } from './dist/core.js'

const s = fresh()
const member = person(s, '100')
Object.assign(member, { sex: 'w', status: 'approved', photo: 'avatar', base: Date.now() + day })
const admin = Object.assign(person(s, '99'), { role: 'owner' })
const send = (u, op, fields = {}) => run(s, u, { op, ...fields })
const view = () => snapshot(s, member, false)
const referral = '/start ref_' + member.refCode
function invite(uid, info = {}) {
  attachReferral(s, uid, referral)
  return Object.assign(person(s, uid), info)
}
const m = (uid) => invite(uid, { sex: 'm', status: 'approved' })
function woman(uid) {
  return invite(uid, {
    sex: 'w', photo: 'portrait', status: 'pending', revision: 'r' + uid,
  })
}
function decide(p, accept) {
  send(admin, 'verify', { id: p.id, revision: p.revision, accept, reason: 'Retry' })
}
function pay(p, amount) {
  const order = { id: crypto.randomUUID(), uid: p.uid, status: 'new', amount, plan: 'base' }
  s.orders.push(order)
  settle(s, order)
  return order
}
function grant(p, paymentConfirmed = false) {
  send(admin, 'grant', { id: p.id, plan: 'base', days: 30, paymentConfirmed })
}
function expect(count, awarded = false) {
  const current = view()
  assert.equal(current.referrals, count)
  assert.deepEqual(current.referralReward, { target: 5, days: 30, earned: awarded })
  assert(!('referralRewardAt' in current.me))
}
const expiry = Date.now() + 10 * day
member.premium = expiry
attachReferral(s, member.uid, referral)
assert.equal(member.invitedBy, undefined)
const a = woman('1'), b = m('2'), c = m('3'), d = woman('web-4'), e = m('5')
const unverified = woman('6'), refunded = m('7'), fake = m('8')
assert.throws(() => send(b, 'grant', { id: e.id, plan: 'base', days: 30, paymentConfirmed: true }))
expect(0)
grant(e)
expect(0)
decide(a, true)
pay(a, 50)
expect(1)
pay(b, 70)
const p = pay(b, 120)
settle(s, p)
expect(2)
grant(c, true)
expect(3)
decide(unverified, false)
refund(s, pay(refunded, 70))
pay(fake, 0)
expect(3)
decide(d, true)
expect(4)
assert.equal(member.premium, expiry)
grant(e, true)
expect(5, true)
assert.equal(member.premium, expiry + 30 * day)
assert(s.audit.some((a) => a.target === e.id && a.action === 'confirmSubscriptionPayment'))
grant(e, true)
send(member, 'read')
expect(5, true)
assert.equal(member.premium, expiry + 30 * day)
const sixth = m('9')
pay(sixth, 70)
expect(6, true)
assert.equal(member.premium, expiry + 30 * day)

const legacy = Object.assign(person(s, '500'), { sex: 'w', status: 'approved', photo: 'avatar', base: Date.now() + day })
for (let i = 0; i < 5; i++)
  Object.assign(person(s, String(200 + i)), {
    invitedBy: legacy.id, sex: 'w', status: 'approved', photo: 'portrait', revision: 'verified',
  })
send(legacy, 'read')
assert(snapshot(s, legacy, true).referralReward.earned)
assert(legacy.premium >= Date.now() + 30 * day - 1000)
console.log('Referral Premium: qualified web and Telegram profiles, both payment paths, no duplicates, idempotent and extends paid time')
const { telegramForm } = await import('./dist/browser.js')
let dialog = '', url = ''
globalThis.document = { documentElement: { dataset: { webLogin: 'off' } } }
globalThis.location = { assign: (value) => { url = value } }
const formContext = {
  tr: (ru) => ru, modal: (_, body) => { dialog = body }, form: () => '',
  inp: () => '', b: () => '', botName: 'example_test_bot',
}
telegramForm({ ...formContext, ref: member.refCode })
assert(dialog.includes('?start=ref_' + member.refCode))
telegramForm({ ...formContext, ref: 'invalid' })
assert(dialog.includes('?start=website"'))
document.documentElement.dataset.webLogin = 'on'
telegramForm({ ...formContext, ref: member.refCode })
assert.equal(url, '')
telegramForm(formContext)
assert.equal(url, '/login')
