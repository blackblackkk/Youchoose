import assert from 'node:assert/strict'
import { guideSteps } from './dist/guide.js'
import { fresh, person, run, snapshot } from './dist/core.js'

const s = fresh(), u = person(s, 'new')
const view = () => snapshot(s, u, true)
const steps = (extra = {}) => guideSteps({ view: view(), ...extra })
assert.equal(guideSteps({ view: null }), null)
assert.equal(steps().stage, 'entry')
assert.equal(steps({ dialog: 'register' }).steps[0][1], 'С чего начать')
assert.equal(steps({ dialog: 'other' }), null)
run(s, u, { op: 'beginEntry', sex: 'm', adult: true })
assert.equal(steps().steps[0][1], 'Доступ к ленте')
run(s, u, { op: 'finishGuide', stage: 'entry' })
assert.equal(steps(), null)
Object.assign(u, { status: 'approved', firstEntry: null, base: Date.now() + 10 ** 6 })
assert.equal(steps().stage, 'member')
assert.equal(steps().steps.length, 5)
assert.equal(steps().steps.at(-1)[2], 'Profile')
run(s, u, { op: 'finishGuide', stage: 'close' })
assert.equal(steps(), null)
assert.equal(snapshot(s, u, false).me.guide.closed, true)
delete u.guide // an existing account is not silently enrolled
assert.equal(steps(), null)
assert.equal(steps({ preview: true }).steps.length, 5)
console.log('Guide: first visit, registration context, members, skip and both app modes passed')
