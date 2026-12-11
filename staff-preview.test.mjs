import assert from 'node:assert/strict'
import { fresh, person, previewStaffFeed } from './dist/core.js'
import { makeShowcase } from './dist/showcase.js'
const s = fresh()
for (const sex of ['m', 'w']) {
  const d = makeShowcase(sex)
  s.users.push(...d.state.users.filter((u) => u !== d.viewer))
  s.ads.push(...d.state.ads)
}
const owner = Object.assign(person(s, 'tOwner'), { role: 'owner' })
const admin = Object.assign(person(s, 'tAdmin'), { role: 'admin', sex: 'm' })
const mod = Object.assign(person(s, 'tMod'), { role: 'mod' })
const user = person(s, 'tUser')
const initial = JSON.stringify(s)
for (const staff of [owner, admin]) {
  const m = previewStaffFeed(s, staff, 'm')
  const w = previewStaffFeed(s, staff, 'w')
  assert.equal(m.length, 20)
  assert.equal(w.length, 20)
  assert.equal(m[0].author.name, 'Алиса')
  assert.equal(w[0].author.name, 'Марк')
  for (const feed of [m, w])
    assert.equal(
      feed.filter(({ author }) => author.subscribedPremium).length,
      4,
    )
  assert(!('id' in m[0]))
  assert(!('id' in w[0].author) && !('bio' in w[0].author))
  assert.throws(() => previewStaffFeed(s, staff, 'unknown'))
}
for (const deny of [mod, user, { ...admin, banned: true }])
  assert.throws(() => previewStaffFeed(s, deny, 'w'), /Нет доступа/)
assert.equal(JSON.stringify(s), initial)
const first = s.ads.find(
  (ad) =>
    ad.title === 'Кофе и прогулка у воды' &&
    s.users.find((u) => u.id === ad.owner).sex === 'w',
)
first.hidden = true
assert.equal(previewStaffFeed(s, owner, 'm').length, 19)
first.hidden = false
owner.blocked.push(first.owner)
assert.equal(previewStaffFeed(s, owner, 'm').length, 19)
console.log(
  'Staff preview passed: both feeds, normal visibility, no private fields, no mutations',
)
