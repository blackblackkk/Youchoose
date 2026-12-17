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

{
  const { accessRequestNotice } = await import('./dist/core.js')
  const s = fresh()
  s.manager = 'SupportConfigured'
  const member = (uid, role, fields) =>
    Object.assign(person(s, uid), { role, ...fields })
  const owner = member('201', 'owner')
  const admin = member('202', 'admin')
  const mod = member('203', 'mod')
  const revoked = member('204', 'mod')
  member('205', 'mod', { alerts: false })
  member('206', 'mod', { banned: true })
  member('207', 'support')
  member('208', 'finance')
  member('web-admin', 'admin')
  const requests = [
    [person(s, '221'), false], // authenticated Telegram Mini App
    [person(s, 'web-222'), true], // standalone website
  ]
  for (const [applicant, web] of requests) {
    const start = s.jobs.length
    run(s, applicant, { op: 'beginEntry', adult: true, sex: 'm' }, web)
    assert.equal(s.jobs.length, start)
    run(s, applicant, { op: 'requestManager' }, web)
    assert(applicant.managerRequest)
    assert.equal(applicant.base, 0)
    assert.equal(applicant.status, 'new')
    assert.throws(() => run(s, applicant, { op: 'requestManager' }, web))
    const notices = s.jobs.slice(start)
    assert.deepEqual(notices.map((j) => j.uid), [owner.uid, admin.uid, mod.uid, revoked.uid])
    for (const notice of notices) {
      assert.equal(notice.kind, accessRequestNotice)
      assert.match(notice.text, /на одобрение доступа/)
      assert(notice.text.includes(applicant.paymentCode))
      assert(!notice.text.includes(applicant.uid))
    }
  }
  revoked.role = 'user' // Recheck actual moderator rights when the bot claims the job.
  const delivered = []
  for (let i = 0; i < s.jobs.length; i++) {
    const claimed = claimNotification(s, Date.now() + 1000, new Set([owner.uid]))
    if (claimed) {
      delivered.push(claimed.uid)
      claimed.status = 'sent'
    }
  }
  assert.deepEqual(delivered, [owner.uid, admin.uid, mod.uid, owner.uid, admin.uid, mod.uid])
  assert(s.jobs.filter((j) => j.uid === revoked.uid).every((j) => j.status === 'failed'))
  assert.throws(() => run(s, mod, { op: 'grant', id: requests[0][0].id, plan: 'base', days: 30 }))
  console.log('Male access requests: both entry points, role checks and no duplicate or automatic grants')
}
