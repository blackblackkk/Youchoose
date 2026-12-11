import assert from 'node:assert/strict'
import {
  avatarArt,
  avatarGroups,
  avatarRecipe,
  defaultAvatar,
} from './dist/avatar.js'
import { fresh, person, run, snapshot } from './dist/core.js'
const store = fresh()
const member = person(store, 'avatar-member')
const other = person(store, 'avatar-other')
const base = defaultAvatar({ name: 'Test' })
const selected = { ...base, hair: 4, skin: 6, glasses: 2, eyes: 2 }
assert.equal(avatarGroups.length, 4)
assert.equal(avatarRecipe(null), null)
assert.equal(avatarRecipe({ ...base, hair: '0' }), null)
assert.equal(avatarRecipe({ ...base, hair: -1 }), null)
assert.equal(avatarRecipe({ ...base, html: '<svg>' }), null)
assert.equal(avatarRecipe({ ...base, tone: 99 }), null)
assert.notEqual(avatarArt(base, 'Avatar'), avatarArt(selected, 'Avatar'))
assert.match(avatarArt(selected, 'Avatar'), /^<svg.+aria-label="Avatar"/)
assert.equal(avatarArt({ ...base, skin: '<script>' }, 'Avatar'), '')
assert.throws(() => run(store, member, { op: 'saveAvatar', avatar: base }))
run(store, member, {
  op: 'saveDraft',
  adult: true,
  sex: 'w',
  age: 24,
  name: 'Test',
  country: 'Estonia',
  city: 'Tallinn',
  bio: 'Test',
})
run(store, member, { op: 'saveAvatar', avatar: selected, id: other.id })
assert.equal(other.avatar, undefined)
assert.equal(member.status, 'new')
assert.equal(member.draft.name, 'Test')
assert.deepEqual(snapshot(store, member, false).me.avatar, selected)
run(store, member, { op: 'profile', task: 'Synthetic', consent: true })
const reviewer = person(store, 'avatar-reviewer')
reviewer.role = 'mod'
assert.deepEqual(
  snapshot(store, reviewer, false).admin.profiles[0].avatar,
  selected,
)
assert.equal(snapshot(store, other, false).admin.profiles, undefined)
assert.throws(() =>
  run(store, member, { op: 'saveAvatar', avatar: { ...base, face: 4 } }),
)
assert.deepEqual(member.avatar, selected)
console.log(
  'Avatar recipe validation, rendering, persistence and visibility passed',
)
