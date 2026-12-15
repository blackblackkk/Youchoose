import assert from 'node:assert/strict'
import { makeShowcase } from './dist/showcase.js'
import { formats, snapshot } from './dist/core.js'
for (const sex of ['m', 'w']) {
  const { state, viewer } = makeShowcase(sex)
  const { ads } = snapshot(state, viewer, true)
  assert.equal(ads.length, 20)
  assert.equal(new Set(ads.map((ad) => ad.author.id)).size, 20)
  assert.equal(new Set(ads.map((ad) => ad.author.name)).size, 20)
  assert(
    ads.every(
      (ad) =>
        ad.goals.length >= 1 &&
        ad.goals.every((g) => formats.includes(g)) &&
        ad.author.sex !== sex &&
        ad.author.avatar,
    ),
  )
  for (const goal of formats.slice(0, 2))
    assert.equal(ads.filter((ad) => ad.goals.includes(goal)).length, 10)
}
console.log(
  'Showcase verified: 20 unique fictional authors and 10 listings per original format in each view',
)

// A staff account gets operational privileges, not a public subscription mark.
for (const sex of ['m', 'w']) {
  const { state, viewer } = makeShowcase(sex)
  const original = snapshot(state, viewer, true).ads
  assert.equal(
    original.filter(({ author }) => author.subscribedPremium).length,
    4,
  )
  const premium = state.users.find(({ id }) => id === original[0].owner)
  const regular = state.users.find(({ id }) => id === original[2].owner)
  assert(
    original[0].author.subscribedPremium &&
      !original[2].author.subscribedPremium,
  )
  premium.premium = Date.now() - 1
  regular.role = 'owner'
  const updated = snapshot(state, viewer, true).ads
  assert.deepEqual(
    updated.map(({ id }) => id),
    original.map(({ id }) => id),
  )
  assert.equal(
    updated.find(({ owner }) => owner === premium.id).author.subscribedPremium,
    false,
  )
  assert.equal(
    updated.find(({ owner }) => owner === regular.id).author.subscribedPremium,
    false,
  )
}
console.log(
  'Premium label follows active subscriptions without elevating staff or changing feed order',
)
