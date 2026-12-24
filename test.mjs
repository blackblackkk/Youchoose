import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import {
  fresh,
  person,
  run,
  snapshot,
  order,
  settle,
  day,
  active,
} from './dist/core.js'
import { storage, upgradeWomenPlan } from './store.mjs'
import { command } from './bot.mjs'
const s = fresh(),
  m = person(s, '1'),
  w = person(s, '2'),
  admin = person(s, '3'),
  other = person(s, '4')
admin.role = 'owner'
const act = (u, op, data = {}) => run(s, u, { op, ...data })
const profile = {
  name: 'Тест',
  age: 26,
  country: 'ОАЭ',
  city: 'Дубай',
  bio: 'Тест',
  task: 'Задание',
  consent: true,
}
for (const [u, sex] of [
  [m, 'm'],
  [w, 'w'],
  [other, 'w'],
]) {
  assert.throws(() => act(u, 'profile', { ...profile, sex }))
  act(u, 'saveDraft', { ...profile, sex, adult: true })
  assert.equal(snapshot(s, u, true).me.draft.name, profile.name)
  assert.equal(snapshot(s, admin, true).admin.profiles.length, 0)
  assert(!active(u))
  if (sex === 'w') u.photo = crypto.randomUUID()
  act(u, 'profile', { task: profile.task, consent: true })
  assert(!u.draft)
  assert(!active(u))
  for (const plan of ['base', 'premium'])
    assert.throws(() => order(s, u, { plan }), /после одобрения анкеты/)
  assert.throws(() =>
    act(u, 'verify', { id: u.id, accept: true, revision: u.revision }),
  )
  act(admin, 'verify', { id: u.id, accept: true, revision: u.revision })
}
assert(!active(w))
assert.throws(() => order(s, w, { plan: 'premium' }))
for (const p of [w, other]) act(admin, 'grant', { id: p.id, plan: 'base', days: 30 })
assert(active(w))
assert(!active(m))
assert.throws(() => order(s, m, { plan: 'premium' }))
const o = order(s, m, { plan: 'base' })
assert.equal(o.amount, 70)
settle(s, o)
assert(!active(m))
assert.equal(o.review, 'pending')
assert.equal(order(s, m, { plan: 'base' }).id, o.id)
assert.throws(() => act(m, 'reviewPayment', { id: o.id }))
const notices = s.jobs.filter((job) => job.kind === 'staff-payment-review')
assert.equal(notices.length, 1)
assert.match(notices[0].text, new RegExp(o.id))
settle(s, o)
assert.equal(
  s.jobs.filter((job) => job.kind === 'staff-payment-review').length,
  1,
)
act(admin, 'reviewPayment', { id: o.id })
const until = m.base
assert.throws(() => act(admin, 'reviewPayment', { id: o.id }))
assert.equal(m.base, until)
const premium = order(s, m, { plan: 'premium' })
assert.equal(premium.amount, 50)
settle(s, premium)
assert.equal(m.premium, 0)
act(admin, 'reviewPayment', { id: premium.id })
assert(active(m))
m.base = 0
assert(!active(m))
m.base = until
const post = {
  title: 'Прогулка',
  body: 'Парк',
  city: 'Дубай',
  country: 'ОАЭ',
  goals: ['Разовые встречи', 'Содержание'],
}
assert.throws(() => act(w, 'post', { ...post, goals: [] }))
act(w, 'post', post)
const a = s.ads[0]
assert.equal(snapshot(s, m, true).ads.length, 0)
assert.throws(() => act(w, 'post', post))
act(admin, 'moderate', { id: a.id, accept: true, revision: a.revision })
assert.equal(snapshot(s, m, true).ads.length, 1)
assert.equal(snapshot(s, other, true).ads.length, 0)
assert(!snapshot(s, m, false).billing)
assert(!snapshot(s, m, true).ads[0].author.uid)
assert.throws(() => act(other, 'reply', { id: a.id, text: 'Нет' }))
act(m, 'reply', { id: a.id, text: 'Привет' })
assert.throws(() => act(m, 'reply', { id: a.id, text: 'Дубль' }))
const id = s.threads[0].id
assert.throws(() => act(m, 'send', { id, text: 'Второе' }))
assert.throws(() => act(admin, 'send', { id, text: 'Чужое' }))
act(w, 'send', { id, text: 'Привет' })
act(m, 'send', { id, text: 'Спасибо' })
assert.equal(snapshot(s, w, true).threads[0].messages.length, 3)
act(w, 'blockChat', { id })
assert.equal(snapshot(s, m, true).threads.length, 0)
assert.throws(() => act(m, 'send', { id, text: 'Нет' }))
act(w, 'post', { ...post, id: a.id })
assert.equal(a.status, 'pending')
assert.throws(() => act(w, 'campaign', { text: 'нет' }))
command(s, w.uid, '/news')
command(s, m.uid, '/news')
act(admin, 'campaign', { sex: 'w', text: 'Новости' })
assert.deepEqual(
  s.jobs.filter((j) => j.campaign).map((j) => j.uid),
  [w.uid],
)
act(admin, 'coupon', {
  code: 'FREE',
  percent: 100,
  fixed: 0,
  days: 2,
  max: 1,
  duration: 7,
})
const free = order(s, w, { plan: 'premium', code: 'free' })
assert.equal(free.amount, 0)
assert.equal(free.review, 'pending')
assert.equal(w.premium, 0)
act(admin, 'reviewPayment', { id: free.id })
assert(w.premium > Date.now() + 31 * day)
assert.throws(() => order(s, other, { plan: 'premium', code: 'FREE' }))
const db = new PGlite(),
  tx = await storage(db)
await tx((s) => person(s, '42'))
await assert.rejects(
  tx((s) => {
    s.users = []
    throw Error('rollback')
  }),
)
assert.equal(await tx((s) => s.users.length), 1)
await db.close()
console.log(
  'Access, moderation, subscriptions, chat, campaigns and PostgreSQL rollback passed',
)
const z = fresh(),
  boss = person(z, 'boss'),
  girl = person(z, 'girl'),
  man = person(z, 'man')
boss.role = 'owner'
Object.assign(girl, {
  status: 'approved',
  sex: 'w',
  base: Date.now() + day,
  photo: crypto.randomUUID(),
})
Object.assign(man, { status: 'approved', sex: 'm', base: Date.now() + day })
z.settings.m = [1, 3, 10, 30, 48]
for (let i = 0; i < 2; i++) {
  run(z, man, { ...post, op: 'post' })
  const ad = z.ads.at(-1)
  run(z, boss, {
    op: 'moderate',
    id: ad.id,
    revision: ad.revision,
    accept: true,
  })
}
z.settings.w[0] = 1
run(z, girl, { op: 'reply', id: z.ads[0].id, text: 'Test' })
assert.throws(() =>
  run(z, girl, { op: 'reply', id: z.ads[1].id, text: 'Test' }),
)
girl.premium = Date.now() + day
run(z, girl, { op: 'reply', id: z.ads[1].id, text: 'Test' })
man.base = 0
assert.equal(snapshot(z, girl, true).ads.length, 0)
assert.equal(snapshot(z, girl, true).threads.length, 0)
assert.throws(() =>
  run(z, girl, { op: 'grant', id: girl.id, plan: 'premium', days: 30 }),
)
assert.throws(() => run(z, girl, { op: 'role', id: girl.id, role: 'admin' }))
assert.deepEqual(snapshot(z, girl, true).admin, {})
console.log('Limits, expiry, Premium and role checks passed')

{
  const state = fresh()
  const now = Date.now()
  const verified = { sex: 'w', status: 'approved', photo: 'portrait' }
  const member = (uid, extra = {}) => Object.assign(person(state, uid), verified, extra)
  const before = member('existing', { premium: now + 15 * day })
  const linked = member('web-existing', { firstEntry: now - day })
  const longer = member('longer', { base: now + 129 * day })
  const pending = member('pending', { status: 'pending', revision: 'v' })
  const admin = member('admin', { role: 'admin' })
  const skip = [pending, admin, member('blocked', { banned: true }),
    member('unverified', { photo: null }), member('male', { sex: 'm' }),
    member('rejected', { status: 'rejected' })]
  const launch = upgradeWomenPlan(state, now)
  assert.equal(launch.count, 3)
  assert.equal(before.base, now + 90 * day)
  assert.equal(before.premium, now + 15 * day)
  assert.equal(longer.base, now + 129 * day)
  assert.equal(snapshot(state, linked).entryStep, 'details')
  assert.equal(linked.base, before.base)
  assert(skip.every(p => !p.base))
  assert(state.orders.every(o => o.amount === 0 && o.days === 90))
  assert(!before.referralPaymentAt && active(before))
  assert.equal(state.jobs.length, 0)
  run(state, admin, { op: 'verify', id: pending.id, revision: 'v', accept: true })
  run(state, admin, { op: 'toggleCode', id: 'LADY90' })
  assert.equal(upgradeWomenPlan(state, now + day).enabled, false)
  assert.equal(pending.base, 0)
  assert.equal(state.orders.length, 3)
  assert.equal(state.codes.length, 1)
  assert.equal(before.base, now + 90 * day)
  const redeem = { op: 'redeemTrial', code: 'lady90' }
  assert.throws(() => run(state, pending, redeem))
  run(state, admin, { op: 'toggleCode', id: 'LADY90' })
  before.base = now - day
  assert(!active(before))
  assert.throws(() => run(state, before, redeem), /уже использован/)
  run(state, pending, redeem)
  assert(active(pending) && !pending.referralPaymentAt)
  console.log('Women’s 90-day transition, existing subscriptions, one-time redemption, expiry and restart OK')
}
process.env.ORIGIN = 'https://example.org'
const welcomeBot = await import('./bot.mjs?welcome-test')
const greeting = welcomeBot.welcomeMessage('123')
assert.equal(
  greeting.get('caption'),
  'You Found · 18+\n\nРазмещайте объявления и знакомьтесь по всему миру.',
)
assert.equal(
  greeting.get('caption'),
  welcomeBot.command(fresh(), '123', '/start test'),
)
assert.equal(greeting.get('photo').type, 'image/jpeg')
assert.ok(greeting.get('photo').size > 0)
assert.deepEqual(JSON.parse(greeting.get('reply_markup')).inline_keyboard, [
  [
    {
      text: 'Открыть',
      web_app: { url: 'https://example.org/mini' },
    },
  ],
])
console.log('Welcome photo, caption and Mini App button passed')

const brandState = fresh()
const txBrand = (fn) => fn(brandState)
const currentBot = { username: 'Youfoundappbot', id: 123 }
assert.equal(welcomeBot.resolveBotName('YouFoundAppBot'), currentBot.username)
assert.equal(welcomeBot.resolveBotName('YouChooseAp_bot'), 'YouChooseAp_bot')
assert.equal(welcomeBot.resolveBotName('unrelated_bot'), undefined)
assert.equal(welcomeBot.resolveBotName(undefined), undefined)
const names = { '': 'YouChoose', ru: 'YouChoose', en: '' }
const calls = []
const originalFetch = globalThis.fetch
try {
  globalThis.fetch = async (target, options) => {
    const method = new URL(target).pathname.split('/').pop()
    calls.push(method)
    const result = (value) => Response.json({ ok: true, result: value })
    if (method === 'setMyProfilePhoto') {
      assert.deepEqual(JSON.parse(options.body.get('photo')), {
        type: 'static',
        photo: 'attach://avatar',
      })
      assert.equal(options.body.get('avatar').type, 'image/jpeg')
      assert(options.body.get('avatar').size > 1000)
      return result(true)
    }
    const input = JSON.parse(options.body)
    if (method === 'getMyName')
      return result({ name: names[input.language_code] })
    if (method === 'setMyName') {
      names[input.language_code] = input.name
      return result(true)
    }
    if (method === 'getMyDescription')
      return result({
        description: 'YouChoose. @YouChooseAp_bot @YouChooseone',
      })
    if (method === 'getMyShortDescription')
      return result({ short_description: '' })
    assert.equal(method, 'setMyDescription')
    assert.equal(
      input.description,
      'You Found. @Youfoundappbot @youfounddating',
    )
    return result(true)
  }
  await welcomeBot.applyBrand({ username: 'unrelated_bot', id: 999 }, txBrand)
  assert.equal(calls.length, 0)
  await welcomeBot.applyBrand(currentBot, txBrand)
  assert.equal(names[''], 'You Found')
  assert.equal(names.ru, 'You Found')
  assert.equal(names.en, '')
  assert(
    brandState.botBrand.name &&
      brandState.botBrand.avatar &&
      brandState.botBrand.descriptions,
  )
  assert.equal(calls.filter((x) => x === 'setMyProfilePhoto').length, 1)
  const count = calls.length
  await welcomeBot.applyBrand(currentBot, txBrand)
  assert.equal(calls.length, count)
} finally {
  globalThis.fetch = originalFetch
}
console.log(
  'You Found name, avatar, description, existing links and one-time setup passed',
)
