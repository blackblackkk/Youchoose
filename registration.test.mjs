import assert from 'node:assert/strict'
import { fresh, person, run, registrationNotice } from './dist/core.js'
import { command, claimNotification } from './bot.mjs'

const s = fresh(),
  owners = new Set(['100001'])
const [owner, admin, optedOut, moderator, banned, staleOwner, applicant] = [
  '100001',
  '100002',
  '100003',
  '100004',
  '100005',
  '100006',
  '100007',
].map((uid) => person(s, uid))
owner.role = staleOwner.role = 'owner'
admin.role = optedOut.role = banned.role = 'admin'
moderator.role = 'mod'
banned.banned = true
command(s, optedOut.uid, '/off')
command(s, moderator.uid, '/on')
for (const cmd of ['/start', '/status']) command(s, applicant.uid, cmd)
const act = (u, op, x = {}) => run(s, u, { ...x, op })
const fields = {
  adult: true,
  name: 'PrivateName',
  age: 24,
  sex: 'w',
  city: 'PrivateCity',
  country: 'PrivateCountry',
  bio: 'PrivateBio',
}
act(applicant, 'saveDraft', fields)
assert.equal(s.jobs.length, 0)
assert.throws(() =>
  act(applicant, 'profile', { consent: false, task: 'PrivateTask' }),
)
assert.equal(s.jobs.length, 0)
act(applicant, 'profile', { consent: true, task: 'PrivateTask' })
assert.equal(applicant.status, 'pending')
const registrations = s.jobs.filter((j) => j.kind === registrationNotice)
assert.deepEqual(
  registrations.map((j) => j.uid),
  [owner.uid, admin.uid, staleOwner.uid],
)
assert.deepEqual(
  s.jobs.filter((j) => j.kind === 'service').map((j) => j.uid),
  [moderator.uid],
)
for (const j of registrations) {
  assert.doesNotMatch(j.text, /Private|100007/)
  assert.match(j.text, /новый участник/)
}
assert.throws(() => act(applicant, 'profile', { consent: true, task: 'test' }))
assert.equal(s.jobs.filter((j) => j.kind === registrationNotice).length, 3)

const now = Date.now() + 1000
assert.equal(claimNotification(s, now, owners).uid, owner.uid)
owner.alerts = false
admin.role = 'user' // Demoted before delivery.
assert.equal(claimNotification(s, now, owners), undefined)
assert.equal(registrations[1].status, 'failed')
assert.equal(claimNotification(s, now, owners).uid, moderator.uid)
assert.equal(claimNotification(s, now, owners), undefined)
assert.equal(registrations[2].status, 'failed') // No longer in trusted owner settings.
owner.alerts = true
assert.equal(claimNotification(s, now + 121000, owners), undefined)
assert.equal(claimNotification(s, now + 121000, owners).uid, moderator.uid)
assert.equal(registrations[0].status, 'failed') // Uncertain sends don't duplicate.

act(owner, 'verify', {
  id: applicant.id,
  revision: applicant.revision,
  accept: false,
  reason: 'Retry',
})
act(applicant, 'saveDraft', fields)
act(applicant, 'profile', { consent: true, task: 'Retry' })
assert.equal(s.jobs.filter((j) => j.kind === registrationNotice).length, 3)
assert.equal(s.jobs.at(-1).text, 'Новая анкета на проверку.')
console.log(
  'First submitted registration, privacy, moderation, recipient re-check, and no duplicates passed',
)
