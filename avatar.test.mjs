import assert from 'node:assert/strict'
import {
  avatarArt,
  avatarFields,
  avatarGroups,
  avatarRecipe,
  defaultAvatar,
  randomAvatar,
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

let seed = 12
const rng = () => {
  seed = (1664525 * seed + 1013904223) >>> 0
  return seed / 4294967296
}
let current = base
const seen = new Set()
for (let i = 0; i < 250; i++) {
  const next = randomAvatar(current, { sex: i % 2 ? 'w' : 'm' }, rng)
  assert.deepEqual(avatarRecipe(next), next)
  assert.notDeepEqual(next, current)
  assert([0, 3].includes(next.beard))
  assert.match(avatarArt(next, 'Avatar'), /^<svg/)
  assert(!avatarArt(next, 'Avatar').includes('undefined'))
  seen.add(JSON.stringify(next))
  current = next
}
assert(seen.size > 200)
for (const { key, options } of avatarFields) {
  const visible = options.flatMap((option, i) => (option.legacy ? [] : [i]))
  const renders = new Set(
    visible.map((i) => avatarArt({ ...base, [key]: i }, 'Avatar')),
  )
  assert.equal(
    renders.size,
    visible.length,
    key + ' choices must render differently',
  )
}
console.log(
  'Random avatar generation passed: 250 complete recipes with visible variation',
)

for (const deprecated of [1, 2]) {
  const saved = { ...base, hair: 5, beard: deprecated }
  assert.deepEqual(avatarRecipe(saved), { ...saved, beard: 0 })
  assert.equal(
    avatarArt(saved, 'Avatar'),
    avatarArt({ ...saved, beard: 0 }, 'Avatar'),
  )
}
