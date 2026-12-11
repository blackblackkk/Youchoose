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
        ad.goals.length === 1 && ad.author.sex !== sex && ad.author.avatar,
    ),
  )
  for (const goal of formats)
    assert.equal(ads.filter((ad) => ad.goals.includes(goal)).length, 10)
}
console.log(
  'Showcase verified: 20 unique fictional authors and 10 listings per format in each view',
)
