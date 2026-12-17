import assert from 'node:assert/strict'
import { makeShowcase } from './dist/showcase.js'
import {
  run,
  person,
  snapshot,
  reviewChat,
  participantThread,
} from './dist/core.js'
const { state: s, viewer: a } = makeShowcase()
const ad = s.ads[0],
  b = s.users.find((u) => u.id === ad.owner)
const user = (role) => Object.assign(person(s, role), { role })
const [owner, admin, mod, support, other] = [
  'owner',
  'admin',
  'mod',
  'support',
  'user',
].map(user)
const act = (u, op, id, fields = {}) => run(s, u, { ...fields, op, id })
const review = (u, id, fields = {}) => reviewChat(s, u, { id, ...fields })
act(a, 'report', ad.id, { reason: 'listing only', threadId: 'forged' })
const listingReport = s.reports[0]
act(a, 'reply', ad.id, { text: 'Initial text' })
const t = s.threads[0]
assert.throws(() => act(a, 'send', t.id, { text: 'Premature' }))
assert.throws(() => review(mod, listingReport.id))
assert.throws(() => review(admin, t.id))
assert.throws(() => participantThread(s, admin, t.id))
act(b, 'send', t.id, { text: 'Sensitive reply', replyTo: 0, nonce: 'test' })
act(b, 'send', t.id, { text: 'Sensitive reply', replyTo: 0, nonce: 'test' })
assert.equal(t.messages.length, 2)
assert.throws(() => act(b, 'send', t.id, { text: 'Another', nonce: 'test' }))
assert.throws(() => act(b, 'send', t.id, { text: 'Another', replyTo: 2 }))
assert.throws(() => act(b, 'react', t.id, { message: 0, reaction: '<b>' }))
act(a, 'react', t.id, { message: 1, reaction: '❤️' })
act(b, 'react', t.id, { message: 1, reaction: '🔥' })
assert.equal(t.messages[1].reactions[a.id], '❤️')
act(a, 'react', t.id, { message: 1, reaction: '' })
assert.deepEqual(t.messages[1].reactions, { [b.id]: '🔥' })
act(a, 'send', t.id, { text: 'First\nsecond', replyTo: 1 })
act(b, 'seen', t.id, { through: 0 })
assert(t.messages[0].seen && !t.messages[2].seen)
assert.throws(() => act(a, 'reportChat', t.id, { message: 9, reason: 'xxx' }))
act(a, 'reportChat', t.id, { reason: 'Review this', message: 1 })
const r = s.reports[0]
assert.equal(r.threadId, t.id)
assert.throws(() =>
  act(a, 'reportChat', t.id, { reason: 'duplicate', message: 1 }),
)
assert(!snapshot(s, mod).admin.reports[1].canReview)
assert(!snapshot(s, support).admin.reports)
assert(snapshot(s, mod).admin.reports[0].canReview)
assert(!JSON.stringify(snapshot(s, admin)).includes('Sensitive reply'))
const previous = structuredClone([s.jobs, t, s.users])
for (const actor of [owner, mod, admin]) {
  const result = review(actor, r.id, { threadId: 'forged' })
  assert.equal(result.message, 1)
  assert.deepEqual(
    result.messages.map((m) => m.text),
    t.messages.map((m) => m.text),
  )
  assert(!JSON.stringify(result).includes('nonce'))
  assert.equal(s.audit[0].action, 'reviewChat')
  assert.equal(s.audit[0].who, actor.uid)
  assert.equal(s.audit[0].target, r.id)
  for (const op of ['send', 'seen', 'react', 'blockChat', 'reportChat']) {
    assert.throws(() =>
      act(actor, op, t.id, {
        message: 0,
        text: 'blocked',
        reason: 'invalid',
        reaction: '🔥',
      }),
    )
  }
}
const n = s.audit.length
assert.deepEqual(
  review(admin, r.id, { refresh: true, count: 3, version: t.version }),
  { unchanged: true },
)
assert.equal(s.audit.length, n)
assert.deepEqual(review(mod, r.id, { refresh: true }).messages[1].reactions, [
  '🔥',
])
assert.deepEqual([s.jobs, t, s.users], previous)
for (const actor of [
  support,
  other,
  a,
  b,
  { ...mod, banned: true },
  { ...mod, role: 'user' },
  { ...a, role: 'admin' },
])
  assert.throws(() => review(actor, r.id))
act(b, 'send', t.id, { text: 'After complaint' })
assert.equal(
  review(mod, r.id, { refresh: true }).messages.at(-1).text,
  'After complaint',
)
act(b, 'blockChat', t.id)
assert.equal(snapshot(s, a).threads.length, 0)
assert.equal(review(mod, r.id).messages.length, 4)
act(mod, 'resolve', r.id)
assert.throws(() => review(owner, r.id))
assert.throws(() => review(mod, r.id, { refresh: true }))
assert(!snapshot(s, owner).admin.reports[0].canReview)
act(b, 'unblock', a.id)
act(b, 'reportChat', t.id, { reason: 'Other direction' })
assert.equal(review(admin, s.reports[0].id).messages[0].reporter, false)
act(a, 'delete')
assert.throws(() => review(mod, s.reports[0].id))
console.log(
  'Chat reports, full read-only history, audit, access revocation, message controls and privacy verified',
)
