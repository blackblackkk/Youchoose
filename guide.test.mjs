import assert from 'node:assert/strict'
import { guideSteps } from './dist/guide.js'
import { fresh, person, run, snapshot } from './dist/core.js'

const s = fresh(), u = person(s, 'new')
const view = () => snapshot(s, u, true)
const steps = (extra = {}) => guideSteps({ view: view(), ...extra })
assert.equal(guideSteps({ view: null }).length, 0)
assert.equal(steps().length, 0)
assert.equal(steps({ dialog: true }).length, 0)
run(s, u, { op: 'beginEntry', sex: 'm', adult: true })
assert.equal(steps().length, 0)
Object.assign(u, { status: 'approved', firstEntry: null, base: Date.now() + 10 ** 6 })
assert.equal(steps().length, 5)
assert.equal(steps().at(-1)[2], 'Profile')
assert.equal(steps({ dialog: true }).length, 0)
run(s, u, { op: 'finishGuide' })
assert.equal(steps().length, 0)
assert.equal(snapshot(s, u, false).me.guide.closed, true)
delete u.guide // an existing account is not silently enrolled
assert.equal(steps().length, 0)
assert.equal(steps({ preview: true }).length, 5)
console.log('Guide: no tips during registration, members, skip and both app modes passed')
