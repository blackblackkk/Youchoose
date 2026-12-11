import assert from 'node:assert/strict'
import {
  active,
  fresh,
  order,
  person,
  run,
  snapshot,
  staffAccess,
} from './dist/core.js'
const s = fresh()
const boss = person(s, 'owner')
const manager = person(s, 'admin')
const member = person(s, 'member')
const mod = person(s, 'mod')
boss.role = 'owner'
manager.role = 'admin'
mod.role = 'mod'
const send = (u, op, x = {}) => run(s, u, { ...x, op })
const fields = {
  adult: true,
  name: 'Пользователь',
  age: 24,
  sex: 'm',
  city: 'Москва',
  country: 'Россия',
  bio: 'Анкета',
}
const listing = {
  goals: ['Разовые встречи'],
  title: 'Встреча',
  body: 'Прогулка',
  city: 'Москва',
  country: 'Россия',
  amount: 100,
  currency: 'USD',
}
for (const staff of [boss, manager]) {
  const view = snapshot(s, staff, true)
  assert.equal(view.staffAccess, true)
  assert.equal(view.access, true)
  assert.equal(view.me.status, 'new')
  assert.equal(view.me.name, undefined)
  assert.equal(view.me.age, undefined)
  assert.equal(view.me.profileVerified, false)
  assert.equal(view.staffProfileReady, false)
  assert.throws(() => send(staff, 'post', listing), /анкету 18/)
  assert.throws(() =>
    send(staff, 'saveStaffProfile', { ...fields, adult: false }),
  )
  assert.throws(() => send(staff, 'saveStaffProfile', { ...fields, age: 17 }))
  assert.throws(() => order(s, staff, { plan: 'base' }), /Служебный доступ/)
  assert.equal(staff.base, 0)
  assert.equal(staff.premium, 0)
}
for (const regular of [mod, member]) {
  assert.equal(staffAccess(regular), false)
  assert.equal(active(regular), false)
  assert.throws(
    () => send(regular, 'saveStaffProfile', { ...fields, role: 'owner' }),
    /Нет доступа/,
  )
  assert.throws(
    () => order(s, regular, { plan: 'base' }),
    /после одобрения анкеты/,
  )
}
send(manager, 'saveStaffProfile', fields)
let view = snapshot(s, manager, true)
assert.equal(view.staffProfileReady, true)
assert.equal(view.me.age, 24)
assert.equal(view.me.profileVerified, false)
assert.equal(view.me.id, manager.id)
assert.equal(manager.status, 'new')
assert.equal(manager.name, undefined)
assert.equal(manager.age, undefined)
assert.equal(s.jobs.length, 0)
send(manager, 'post', listing)
const [ad] = s.ads
assert.equal(ad.owner, manager.id)
assert.equal(ad.status, 'pending')
const own = snapshot(s, manager, true).ads[0].author
assert.equal(own.name, fields.name)
assert.equal(own.profileVerified, false)
assert.equal(own.premium, true)
send(boss, 'ban', { id: manager.id })
assert.equal(active(manager), false)
assert.throws(() => send(manager, 'saveStaffProfile', fields), /приостановлен/)
send(boss, 'ban', { id: manager.id })
send(boss, 'role', { id: manager.id, role: 'user' })
view = snapshot(s, manager, true)
assert.equal(view.staffAccess, false)
assert.equal(view.access, false)
assert.equal(view.me.name, undefined)
assert.equal(view.me.age, undefined)
assert.equal(view.me.staffProfile, undefined)
assert.deepEqual(view.admin, {})
assert.equal(view.ads[0].author.name, undefined)
assert.equal(s.orders.length, 0)
console.log(
  'YouChoose: staff access, age gates, banned/demoted users, no invented video or payment state OK',
)
