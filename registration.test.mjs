import assert from 'node:assert/strict'
import { fresh, person, run, registrationNotice, snapshot } from './dist/core.js'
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

{
  const s = fresh()
  const owner = Object.assign(person(s, '601'), { role: 'owner' })
  const admin = Object.assign(person(s, '602'), { role: 'admin' })
  const mod = Object.assign(person(s, '603'), { role: 'mod' })
  const user = person(s, '604')
  const buyer = person(s, 'web-605')
  const legacy = person(s, '606')
  const blocked = person(s, '607')
  const start = { op: 'beginEntry', sex: 'm', adult: true }
  run(s, buyer, start)
  assert.equal(snapshot(s, admin).admin.accessRequests.length, 0)
  run(s, buyer, { op: 'requestManager' })
  const at = buyer.accessRequestedAt
  run(s, admin, { op: 'direct', id: buyer.id, text: 'Инструкция' })
  assert.equal(buyer.managerRequest, undefined)
  assert.equal(buyer.managerMessage, 'Инструкция')
  assert.throws(() => run(s, buyer, { op: 'requestManager' }))
  Object.assign(legacy, { sex: 'm', firstEntry: at, managerRequest: at - 1000 })
  Object.assign(blocked, { sex: 'm', banned: true, managerRequest: at })
  assert.deepEqual(snapshot(s, mod).admin.accessRequests.map((p) => p.id), [legacy.id, buyer.id])
  assert.deepEqual(Object.keys(snapshot(s, mod).admin.accessRequests[1]), ['id', 'name', 'sex', 'paymentCode', 'at', 'fromWeb'])
  assert.equal(snapshot(s, user).admin?.accessRequests, undefined)
  const app = { op: 'approveAccessRequest', id: buyer.id, requestAt: String(at), days: '90', paymentConfirmed: true }
  assert.throws(() => run(s, mod, app), /Нет доступа/)
  assert.throws(() => run(s, admin, { ...app, paymentConfirmed: false }), /получение оплаты/)
  assert.throws(() => run(s, admin, { ...app, days: 999 }), /срок подписки/)
  assert.throws(() => run(s, admin, { ...app, requestAt: at - 1 }), /уже обработана/)
  assert.throws(() => run(s, admin, { ...app, id: blocked.id }), /уже обработана/)
  assert.equal(buyer.base, 0)
  run(s, admin, app)
  const paidThrough = buyer.base
  assert(Math.abs(paidThrough - Date.now() - 90 * 86400000) < 5000)
  assert(buyer.referralPaymentAt && !buyer.accessRequestedAt)
  assert.equal(snapshot(s, buyer).entryStep, 'details')
  assert.throws(() => run(s, owner, app), /уже обработана/)
  assert.equal(buyer.base, paidThrough)
  assert(s.audit.some((a) => a.action === 'approveAccessRequest' && a.target === buyer.id))
  run(s, owner, { ...app, id: legacy.id, requestAt: at - 1000, days: 30 })
  assert.equal(snapshot(s, admin).admin.accessRequests.length, 0)
  console.log('Approval queue: pending survives replies, least-privilege review, 30 and 90 days, no duplicate grant')
}

{
  const { accessRequestNotice } = await import('./dist/core.js')
  const s = fresh()
  const owner = Object.assign(person(s, '801'), { role: 'owner' })
  const moderator = Object.assign(person(s, '802'), { role: 'mod' })
  const applicants = [[person(s, '811'), false], [person(s, 'web-812'), true]]
  for (const [u, viaWeb] of applicants) {
    run(s, u, { op: 'beginEntry', adult: true, sex: 'm' }, viaWeb)
    const n = s.jobs.length
    run(s, u, { op: 'paymentOpened' }, viaWeb)
    run(s, u, { op: 'paymentOpened' }, viaWeb)
    assert.throws(() => run(s, u, { op: 'requestManager' }, viaWeb))
    assert(u.accessRequestedAt && u.autoAccessRequested)
    assert.equal(u.base, 0)
    const jobs = s.jobs.slice(n)
    assert.deepEqual(jobs.map((j) => j.uid), [owner.uid, moderator.uid])
    assert(jobs.every((j) => j.kind === accessRequestNotice && j.text.includes(u.paymentCode) &&
      j.accessRequestId === u.id && j.accessRequestAt === u.accessRequestedAt))
  }
  assert.equal(snapshot(s, owner).admin.accessRequests.length, 2)
  const [leaving] = applicants[0]
  run(s, leaving, { op: 'changeEntry' }, false)
  assert(!leaving.accessRequestedAt && !leaving.sex)
  assert.equal(snapshot(s, owner).admin.accessRequests.length, 1)
  assert(!claimNotification(s, Date.now() + 1000, new Set([owner.uid])))
  assert.equal(s.jobs[0].status, 'failed')
  const [buyer] = applicants[1]
  run(s, owner, { op: 'approveAccessRequest', id: buyer.id, requestAt: buyer.accessRequestedAt, paymentConfirmed: true, days: 30 })
  assert(buyer.base > Date.now() && !buyer.autoAccessRequested)
  assert.throws(() => run(s, buyer, { op: 'paymentOpened' }, true))
  console.log('First visible payment creates one request, supports cancel, and does not record an unverified payment')
}

{
  const { applicantLink, reviewApplicant } = await import('./dist/core.js')
  const s = fresh()
  const mod = Object.assign(person(s, '803'), { role: 'mod' })
  const admin = Object.assign(person(s, '804'), { role: 'admin' })
  const browser = Object.assign(person(s, 'web-805'), {
    status: 'pending', username: 'not_a_telegram_login',
  })
  const woman = Object.assign(person(s, '806'), { status: 'pending', username: 'Valid_name' })
  const buyer = person(s, '807')
  run(s, buyer, { op: 'beginEntry', sex: 'm', adult: true })
  run(s, buyer, { op: 'paymentOpened' })
  for (const actor of [admin, mod]) {
    const { profiles, accessRequests } = snapshot(s, actor).admin
    assert.equal(applicantLink(profiles[0], 'demo_bot'), undefined)
    assert.equal(applicantLink(profiles[1], 'demo_bot'), 'https://t.me/Valid_name?profile')
    assert.equal(applicantLink(accessRequests[0], 'demo_bot'),
      'https://t.me/demo_bot?start=applicant_' + buyer.id)
    assert.equal(reviewApplicant(s, actor, woman.id), woman)
    assert.equal(reviewApplicant(s, actor, browser.id), undefined)
    assert.equal(reviewApplicant(s, actor, buyer.id), buyer)
    assert(!Object.hasOwn(profiles[1], 'uid'))
  }
  assert.equal(claimNotification(s).applicantButton.url, 'tg://user?id=807')
  assert(!JSON.stringify(s.jobs).includes('tg://user'))
  woman.username = 'bad/link?test'
  assert.equal(snapshot(s, mod).admin.profiles[1].telegram.username, '')
  for (const actor of [buyer, { ...mod, banned: true }, { ...mod, role: 'support' }])
    assert.equal(reviewApplicant(s, actor, woman.id), undefined)
  woman.status = 'approved'
  assert.equal(reviewApplicant(s, mod, woman.id), undefined)
  console.log('Telegram application profiles: direct, ID fallback, unlinked, stale, denied and role checks passed')
}
