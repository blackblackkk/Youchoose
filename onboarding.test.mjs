import assert from 'node:assert/strict'
import {
  fresh,
  matchMember,
  paymentLink,
  upgradeBaseTariffs,
  baseOptions,
  ensurePaymentCode,
  person,
  active,
  run,
  questions,
  interests,
  formats,
  snapshot,
  attachReferral,
  uniquePartnerOffers,
  partnerOfferDescription,
  order,
  searchAds,
  previewStaffFeed,
} from './dist/core.js'
import { command } from './bot.mjs'
const s = fresh(),
  admin = Object.assign(person(s, '1'), { role: 'owner' }),
  w = person(s, '2')
const profile = {
  op: 'register',
  adult: true,
  consent: true,
  sex: 'w',
  age: 26,
  name: 'A',
  city: 'Москва',
  country: 'Россия',
  bio: 'Тест',
  interests: interests.slice(1, 3),
  ...Object.fromEntries(
    Object.entries(questions).map(([k, arr]) => [k, arr[0]]),
  ),
}
for (const bad of [
  { age: 17 },
  { interests: [] },
  { pace: 'x' },
  { consent: false },
  { adult: false },
  { sex: 'x' },
  { interests: interests.slice(0, 6) },
])
  assert.throws(() => run(s, w, { ...profile, ...bad }))
run(s, w, profile)
assert(!active(w) && w.draft.ticket)
assert(!active({ ...w, sex: 'w', status: 'approved' }))
w.photo = crypto.randomUUID()
run(s, w, { op: 'profile', consent: true, task: 'test' })
assert(!active(w))
run(s, admin, { op: 'verify', id: w.id, revision: w.revision, accept: true })
assert(!active(w))
run(s, admin, { op: 'grant', id: w.id, plan: 'base', days: 30 })
assert(active(w))
const start = '/start ref_' + w.refCode
attachReferral(s, w.uid, start)
assert(!w.invitedBy)
attachReferral(s, '3', start)
const m = person(s, '3')
attachReferral(s, '3', '/start ref_' + admin.refCode)
assert.equal(m.invitedBy, w.id)
assert.equal(snapshot(s, w, false).referrals, 0)
run(s, m, { ...profile, sex: 'm' })
assert.equal(snapshot(s, w, false).referrals, 0)
assert(!active(m) && !m.photo && !m.draft)
const initial = snapshot(s, m, true)
assert.equal(initial.manager, 'YouFoundsupport')
const code = initial.me.paymentCode
assert.match(code, /^YF-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/)
assert.notEqual(code, w.paymentCode)
assert.equal(snapshot(s, m, false).me.paymentCode, code)
assert.equal(snapshot(s, m, false).admin.users, undefined)
const support = Object.assign(person(s, 'support'), { role: 'support' })
const users = snapshot(s, support, false).admin.users
assert.deepEqual(
  users
    .filter((p) => matchMember(p, code.toLowerCase().replaceAll('-', '')))
    .map((p) => p.id),
  [m.id],
)
assert(!matchMember({ ...w, name: code }, code))
assert.throws(() =>
  run(s, support, { op: 'grant', id: m.id, plan: 'base', days: 30 }),
)
const priorTerms = { base: 50, premium: 65, discount: 10 }
upgradeBaseTariffs(priorTerms)
assert.deepEqual(priorTerms, { base: 70, baseQuarter: 120, womenBase: 30, premium: 65, discount: 10 })
assert.deepEqual(baseOptions(priorTerms, 'w'), [{ months: 1, days: 30, price: 27 }])
assert.deepEqual(baseOptions(priorTerms).map((t) => t.price), [63, 108])
priorTerms.base = 75
upgradeBaseTariffs(priorTerms)
assert.equal(priorTerms.base, 75)
const url = new URL(paymentLink(initial.manager, code, 'base', false))
assert.equal(url.origin + url.pathname, 'https://t.me/YouFoundsupport')
assert(url.searchParams.get('text').includes(code))
assert(url.searchParams.get('text').includes('Основной'))
assert(!url.searchParams.get('text').includes(m.id))
assert(!active(m))
assert(
  decodeURIComponent(
    paymentLink(initial.manager, code, 'premium', true),
  ).includes('продлить подписку You Found, тариф «Premium»'),
)
delete support.paymentCode
const restored = ensurePaymentCode(s, support)
assert(restored && restored !== code)
assert.equal(ensurePaymentCode(s, support), restored)
assert.throws(() => order(s, m, { plan: 'base' }))
assert.throws(() => run(s, m, { op: 'manager', manager: '@BadHandle' }))
run(s, m, { op: 'requestManager' })
assert(m.managerRequest)
assert.throws(() => run(s, m, { op: 'requestManager' }))
run(s, admin, { op: 'direct', id: m.id, text: 'Manager' })
assert(!m.managerRequest && s.jobs.at(-1).kind === 'manager-reply')
command(s, m.uid, '/off')
assert(!m.managerReply)
assert.throws(() =>
  run(s, admin, { op: 'manager', manager: 'https://example.com/abc' }),
)
run(s, admin, { op: 'manager', manager: 'https://t.me/ExampleManager' })
assert.equal(snapshot(s, m, false).manager, 'ExampleManager')
run(s, admin, { op: 'grant', id: m.id, plan: 'base', days: 30 })
assert(active(m))
assert.equal(m.paymentCode, code)
const partner = {
  op: 'partner',
  title: 'Test',
  body: 'Бесплатный тестовый урок',
  link: 'https://example.org',
}
assert.throws(() => run(s, w, partner))
assert.throws(() => run(s, admin, { ...partner, link: 'javascript:alert(1)' }))
run(s, admin, partner)
const id = s.partners[0].id
assert.throws(
  () => run(s, admin, { ...partner, title: ' TEST! ', body: 'Другие условия' }),
  /уже есть/,
)
assert.throws(
  () => run(s, admin, { ...partner, title: 'Другое название', body: 'бесплатный  тестовый урок!' }),
  /уже есть/,
)
assert.throws(
  () => run(s, admin, { ...partner, title: 'Повтор', body: 'Повтор!' }),
  /не повторяйте название/,
)
run(s, admin, { ...partner, title: 'Другой урок', body: 'Скидка на второй урок' })
const secondId = s.partners[1].id
const legacy = { ...s.partners[0], id: 'legacy', title: 'TEST!', body: 'Новые условия' }
assert.equal(uniquePartnerOffers([...s.partners, legacy]).length, 2)
assert.equal(partnerOfferDescription({ title: 'Без повтора', body: 'без повтора!' }), '')
run(s, admin, { op: 'removePartner', id: secondId })
run(s, admin, { ...partner, id, title: 'Updated' })
assert.equal(snapshot(s, m, false).partners[0].title, 'Updated')
run(s, admin, { op: 'removePartner', id })
assert.equal(s.partners.length, 0)
run(s, w, {
  op: 'post',
  title: 'Прогулка у реки',
  body: 'Кофе в центре',
  city: 'Москва',
  country: 'Россия',
  goals: formats,
  amount: 500,
  currency: 'EUR',
})
const ad = s.ads[0]
assert(!('amount' in ad) && !('currency' in ad))
run(s, admin, {
  op: 'moderate',
  id: ad.id,
  revision: ad.revision,
  accept: true,
})
Object.assign(ad, { currency: 'EUR', amount: 500 })
for (const ad of [
  snapshot(s, w, false).ads[0],
  snapshot(s, m, false).ads[0],
  snapshot(s, admin, false).admin.ads[0],
  previewStaffFeed(s, admin, 'm')[0],
]) {
  assert(!('amount' in ad) && !('currency' in ad))
  assert(!ad.author.refCode && !ad.author.invitedBy && !ad.author.paymentCode)
}
const ads = snapshot(s, m, false).ads
assert.equal(
  searchAds(ads, m.id, formats[1], {
    q: 'КОФЕ реки',
    interest: interests[1],
    city: 'моск',
    min: 22,
    max: 29,
    photo: true,
    meeting: questions.meeting[0],
  }).length,
  1,
)
for (const f of [
  { min: 30 },
  { max: 23 },
  { q: 'Дубай' },
  { interest: interests[0] },
  { online: true },
  { city: 'Сочи' },
])
  assert.equal(searchAds(ads, m.id, '', f).length, 0)
console.log(
  'Onboarding, manager requests, referrals, offers, price removal and filters passed',
)
