import assert from 'node:assert/strict'
import {
  avatarArt,
  avatarFields,
  avatarGroups,
  avatarGroupsFor,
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

for (const sex of ['m', 'w']) {
  const groups = avatarGroupsFor(sex)
  const details = groups.find(({ id }) => id === 'detail').fields
  assert.equal(
    details.some(({ key }) => key === 'beard'),
    sex === 'm',
  )
  assert.equal(
    details.some(({ key }) => key === 'lips'),
    sex === 'w',
  )
}
for (const face of [0, 1, 2, 3]) {
  const a = { ...base, face, hair: 7 }
  const silhouette = (sex) =>
    [
      ...avatarArt(a, 'Avatar', sex).matchAll(
        /<path class="avatar-head" fill="[^"]+" d="([^"]+)"/g,
      ),
    ]
      .map((match) => match[1])
      .join('')
  assert.notEqual(silhouette('m'), silhouette('w'))
}
assert.deepEqual(avatarRecipe(base, 'w'), base)
assert.deepEqual(avatarRecipe({ ...base, beard: 3, lips: 4 }, 'w'), {
  ...base,
  lips: 4,
})
assert.deepEqual(avatarRecipe({ ...base, lips: 0 }, 'w'), base)
assert.deepEqual(avatarRecipe({ ...base, lips: 4 }, 'm'), base)
for (const lips of [-1, 5, '2', '"><script>'])
  assert.equal(avatarRecipe({ ...base, lips }, 'w'), null)
const lipColors = avatarGroupsFor('w')
  .find(({ id }) => id === 'detail')
  .fields.find(({ key }) => key === 'lips').options
const looks = lipColors.map((_, lips) =>
  avatarArt({ ...base, lips }, 'Avatar', 'w'),
)
assert.equal(new Set(looks).size, lipColors.length)
assert.equal(avatarArt({ ...base, beard: 3 }, 'Avatar', 'w'), looks[0])
assert.equal(
  avatarArt({ ...base, lips: 4 }, 'Avatar', 'm'),
  avatarArt(base, 'Avatar', 'm'),
)
run(store, member, {
  op: 'saveAvatar',
  avatar: { ...selected, lips: 2, beard: 3 },
})
assert.deepEqual(snapshot(store, member, false).me.avatar, {
  ...selected,
  lips: 2,
})
assert.equal(snapshot(store, reviewer, false).admin.profiles[0].avatar.lips, 2)
for (let i = 0; i < 80; i++) {
  for (const sex of ['m', 'w']) {
    const next = randomAvatar(base, { sex }, rng)
    assert.deepEqual(avatarRecipe(next, sex), next)
    assert(!avatarArt(next, 'Avatar', sex).includes('undefined'))
  }
}
console.log(
  'Separate head silhouettes, lip palette, profile and legacy compatibility passed',
)

const woman = { ...base, hair: 7, beard: 3, lips: 2, face: 3, glasses: 2 }
const currentWoman = { ...woman, hair: 0, beard: 0 }
const hairField = (sex) =>
  avatarGroupsFor(sex).find(({ id }) => id === 'hair').fields[0]
assert.equal(hairField('w').options[7].legacy, true)
assert(!hairField('m').options[7].legacy)
assert.deepEqual(avatarRecipe(woman, 'w'), currentWoman)
assert.equal(
  avatarArt(woman, 'Avatar', 'w'),
  avatarArt(currentWoman, 'Avatar', 'w'),
)
assert.equal(avatarRecipe({ ...base, hair: 7 }, 'm').hair, 7)
run(store, member, { op: 'saveAvatar', avatar: woman })
assert.deepEqual(snapshot(store, member, false).me.avatar, currentWoman)
assert.deepEqual(
  snapshot(store, reviewer, false).admin.profiles[0].avatar,
  currentWoman,
)
for (const sex of ['w', 'm']) {
  for (let i = 0; i < 250; i++) {
    const next = randomAvatar(base, { sex }, rng)
    if (sex === 'w') assert(next.hair !== 7 && next.beard === 0)
    assert.deepEqual(avatarRecipe(next, sex), next)
  }
  for (const face of [0, 1, 2, 3])
    for (const hair of hairField(sex).options.keys())
      for (const glasses of [0, 1, 2]) {
        const a = { ...base, face, hair, glasses, beard: sex === 'm' ? 3 : 0 }
        const art = avatarArt(a, 'Avatar', sex)
        assert(!/undefined|NaN/.test(art))
        assert.equal(art.includes('avatar-hair-crop'), hair === 6)
        assert.equal(art.includes('avatar-beard'), sex === 'm')
      }
}
console.log(
  'Retired female bald choice is hidden and safely normalized; both styles render all hair/face/glasses combinations',
)

const beardContours = [0, 1, 2, 3].map((face) => {
  const withBeard = { ...base, face, beard: 3 }
  assert.equal(avatarRecipe(withBeard, 'm').beard, 3)
  assert(
    !avatarArt({ ...withBeard, beard: 0 }, 'Avatar', 'm').includes(
      'avatar-beard',
    ),
  )
  return avatarArt(withBeard, 'Avatar', 'm').match(
    /class="avatar-beard" d="([^"]+)"/,
  )?.[1]
})
assert(beardContours.every(Boolean))
assert.equal(new Set(beardContours).size, 4)

const { portraitLooks } = await import('./dist/avatar.js')
for (const sex of ['m', 'w']) {
  const looks = portraitLooks(sex)
  assert.equal(looks.length, 8)
  const designs = new Set()
  for (const { recipe } of looks) {
    assert.deepEqual(avatarRecipe(recipe, sex), recipe)
    const art = avatarArt(recipe, 'Avatar', sex)
    assert(!/NaN|undefined|<script/.test(art))
    designs.add(art)
  }
  assert.equal(designs.size, 8)
  for (const key of ['gaze', 'smile', 'marks', 'jewels', 'collar']) {
    const field = avatarFields.find((f) => f.key === key)
    for (const bad of [null, 1.2, '0', -1, field.options.length])
      assert.equal(avatarRecipe({ ...base, [key]: bad }, sex), null)
    assert.deepEqual(avatarRecipe({ ...base, [key]: 0 }, sex), base)
  }
}
const styled = {
  ...selected,
  gaze: 1,
  marks: 1,
  collar: 2,
  smile: 1,
  jewels: 2,
  hair: 10,
  tone: 7,
  backdrop: 5,
}
run(store, member, { op: 'saveAvatar', avatar: styled })
assert.deepEqual(snapshot(store, member, false).me.avatar, styled)
assert.deepEqual(
  snapshot(store, reviewer, false).admin.profiles[0].avatar,
  styled,
)
console.log(
  '16 portrait presets, optional traits and saved customization passed',
)
