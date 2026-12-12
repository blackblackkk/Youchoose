import assert from 'node:assert/strict'
import {
  fresh,
  person,
  active,
  run,
  questions,
  interests,
  formats,
  snapshot,
  attachReferral,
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
assert.equal(snapshot(s, w, false).referrals, 1)
assert(!active(m) && !m.photo && !m.draft)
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
const partner = {
  op: 'partner',
  title: 'Test',
  body: 'Test',
  link: 'https://example.org',
}
assert.throws(() => run(s, w, partner))
assert.throws(() => run(s, admin, { ...partner, link: 'javascript:alert(1)' }))
run(s, admin, partner)
const id = s.partners[0].id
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
  assert(!ad.author.refCode && !ad.author.invitedBy)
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
