import assert from 'node:assert/strict'
import { makeShowcase } from './dist/showcase.js'
import { run, snapshot, searchAds, person, day, listingReviewNotice } from './dist/core.js'
import { claimNotification } from './bot.mjs'

const { state: s, viewer: user } = makeShowcase()
const view = (u = user) => snapshot(s, u, false)
const act = (u, op, id, fields = {}) => run(s, u, { op, id, ...fields }, false)
const admin = Object.assign(person(s, 'staff'), { role: 'owner' })
const listing = s.ads[0],
  id = listing.id,
  author = s.users.find((u) => u.id === listing.owner)
assert.equal(view(author).activeListings, 1)
assert.equal(view().activeListings, 0)
const save = () => act(user, 'bookmark', id, { enabled: true })
save()
save()
assert.deepEqual(view().me.saved, [id])
assert(!('saved' in view().ads[0].author))
assert(!('saved' in view(admin).admin.users.find((u) => u.id === user.id)))
assert.throws(() => act(author, 'bookmark', id, { enabled: true }))
listing.hidden = true
assert.equal(view(author).activeListings, 0)
assert.deepEqual(view().me.saved, [])
assert.throws(save)
listing.hidden = false
act(user, 'bookmark', id, { enabled: false })
assert.deepEqual(view().me.saved, [])
const choice = s.ads.find((a) => a.goals.includes('Другое'))
const filter = { city: choice.city, country: choice.country, min: 18, max: 50 }
assert.equal(searchAds(view().ads, user.id, 'Другое', filter).length, 1)
assert.equal(
  searchAds(view().ads, user.id, 'Другое', { ...filter, city: 'Берлин' })
    .length,
  0,
)
assert.equal(
  searchAds(view().ads, user.id, 'Другое', { ...filter, min: 45 }).length,
  0,
)

for (let i = 0; i < 3; i++) {
  const v = i
    ? Object.assign(person(s, 'contact' + i), {
        sex: 'm',
        status: 'approved',
        base: Date.now() + day,
      })
    : user
  act(v, 'reply', id, { text: 'Добрый день!' })
  const t = s.threads[0]
  const vote = (score) => act(v, 'rate', t.id, { score })
  assert.throws(() => vote(1))
  act(author, 'send', t.id, { text: 'Здравствуйте!' })
  assert.throws(() => act(admin, 'rate', t.id, { score: 5 }))
  assert.throws(() => vote(0))
  assert.throws(() => vote(6))
  vote(3)
  vote(5 - i)
  assert.equal(view(v).threads[0].myScore, 5 - i)
  assert.equal(
    view(author).threads.find((item) => item.id === t.id).myScore,
    undefined,
  )
  assert.equal(s.ratings.length, i + 1)
  if (i < 2) assert.equal(view(author).me.rating, null)
}
assert.deepEqual(view(author).me.rating, { score: 4, count: 3 })
assert.deepEqual(view().ads[0].author.rating, { score: 4, count: 3 })
save()
act(user, 'block', id)
assert.deepEqual(view().me.saved, [])
assert.throws(save)
assert.throws(() => act(user, 'rate', s.threads.at(-1).id, { score: 1 }))
act(user, 'unblock', author.id)
assert.equal(view().conciergeContact, 'YouFoundsupport')
const contact = { conciergeContact: '@ExampleSupport' }
assert.throws(() => act(user, 'conciergeContact', '', contact))
assert.throws(() =>
  act(admin, 'conciergeContact', '', {
    conciergeContact: 'https://example.com',
  }),
)
act(admin, 'conciergeContact', '', contact)
assert.equal(view().conciergeContact, 'ExampleSupport')
act(admin, 'partner', '', {
  title: 'Example',
  body: 'Offer',
  link: 'https://example.org/',
  onSubscription: true,
})
assert(view().partners[0].onSubscription)
act(admin, 'erase', author.id)
assert.equal(s.ratings.length, 0)
assert.deepEqual(user.saved, [])
console.log(
  'Home: favorites, visibility, communication ratings, concierge and partner slots passed',
)

// Ads created from the category picker use the same moderation and visibility gates.
{
  const { state, viewer } = makeShowcase()
  const mod = Object.assign(person(state, 'reviewer'), { role: 'mod' })
  const [allowed, excepted, outside, late] = state.users.slice(1, 5)
  Object.assign(excepted, { username: 'Hidden_User' })
  outside.age = 45
  late.age = 31
  const write = (params) =>
    run(state, viewer, {
      op: 'post',
      category: 'Другое',
      goals: ['Другое'],
      body: 'Ищу компанию для книжного клуба',
      country: 'Россия',
      city: 'Москва',
      minAge: '24',
      maxAge: '31',
      availability: 'Выходные',
      pace: 'Сначала переписка',
      exclusions: '@Hidden_User, @future_name @HIDDEN_USER',
      ...params,
    })
  for (const params of [
    { minAge: 17 },
    { maxAge: '111' },
    { minAge: 36 },
    { body: 'a'.repeat(501) },
    { category: 'Test' },
    { goals: ['Общение'] },
    { exclusions: 'https://t.me/invalid' },
    { pace: 'unknown' },
  ])
    assert.throws(() => write(params))
  write()
  const item = state.ads.at(-1)
  const get = (u) => snapshot(state, u, false).ads.find((a) => a.id === item.id)
  const approve = () =>
    run(state, mod, {
      op: 'moderate',
      id: item.id,
      revision: item.revision,
      accept: true,
    })
  assert.equal(item.status, 'pending')
  assert(!get(allowed))
  assert.deepEqual(get(viewer).excluded, ['hidden_user', 'future_name'])
  assert(!('excludedIds' in get(viewer)))
  assert(
    !JSON.stringify(snapshot(state, mod, false).admin.ads).includes(
      'future_name',
    ),
  )
  approve()
  assert.equal(get(allowed).title, 'Другое')
  assert.equal(get(allowed).availability, 'Выходные')
  assert(!('excluded' in get(allowed)) && !('excludedIds' in get(allowed)))
  assert(!get(excepted) && !get(outside))
  excepted.username = 'changed_name'
  assert(!get(excepted))
  assert(get(late))
  late.username = 'Future_Name'
  run(state, late, { op: 'read' })
  assert(!get(late))
  late.username = 'another_name'
  assert(!get(late))
  for (const op of ['reply', 'view', 'bookmark'])
    assert.throws(() =>
      run(state, excepted, { op, id: item.id, text: 'Привет!', enabled: true }),
    )
  write({
    id: item.id,
    exclusions: '@future_name',
    title: 'Клуб',
    body: 'А'.repeat(500),
  })
  assert(!get(allowed))
  approve()
  assert(get(excepted) && !get(late))
  assert.equal(get(allowed).title, 'Клуб')
  assert.equal(
    searchAds(snapshot(state, allowed, false).ads, allowed.id, 'Другое', {
      city: 'Москва',
    }).length,
    1,
  )
}
console.log(
  'Listing wizard: moderation, age range, usernames, edits and privacy passed',
)

// Dialogue privacy follows in-app conversations, not Telegram handles.
{
  const { state, viewer: owner } = makeShowcase()
  const mod = Object.assign(person(state, 'privacy-reviewer'), { role: 'mod' })
  const [initiatedByOwner, initiatedByPeer, stranger] = state.users.slice(1, 4)
  const get = (u, a) => snapshot(state, u, false).ads.find((x) => x.id === a.id)
  const post = (opts = {}) => {
    run(state, owner, {
      op: 'post',
      category: 'Общение',
      goals: ['Общение'],
      body: 'Ищу компанию на выставку',
      country: 'Россия',
      city: 'Москва',
      ...opts,
    })
    return state.ads.find((a) => a.id === opts.id) || state.ads.at(-1)
  }
  const approve = (a) =>
    run(state, mod, {
      op: 'moderate',
      id: a.id,
      revision: a.revision,
      accept: true,
    })
  const reply = (u, a) =>
    run(state, u, { op: 'reply', id: a.id, text: 'Привет!' })
  assert.throws(() => post({ hideFromDialogues: 'false' }))
  const open = post({ hideFromDialogues: false })
  approve(open)
  reply(
    owner,
    state.ads.find((a) => a.owner === initiatedByOwner.id),
  )
  reply(initiatedByPeer, open)
  const hidden = post({ hideFromDialogues: true })
  approve(hidden)
  assert.equal(get(owner, hidden).hideFromDialogues, true)
  assert(!('hideFromDialogues' in get(stranger, hidden)))
  assert(
    !(
      'hideFromDialogues' in
      snapshot(state, mod, false).admin.ads.find((a) => a.id === hidden.id)
    ),
  )
  for (const peer of [initiatedByOwner, initiatedByPeer]) {
    assert(!get(peer, hidden))
    assert(get(peer, open))
    for (const op of ['reply', 'view', 'bookmark'])
      assert.throws(() =>
        run(state, peer, { op, id: hidden.id, text: 'Привет!', enabled: true }),
      )
    const thread = snapshot(state, peer, false).threads[0]
    run(state, thread.to === owner.id ? owner : peer, {
      op: 'send',
      id: thread.id,
      text: 'Продолжим общение',
    })
  }
  run(state, stranger, { op: 'bookmark', id: hidden.id, enabled: true })
  assert(snapshot(state, stranger, false).me.saved.includes(hidden.id))
  reply(stranger, hidden)
  const freshView = snapshot(state, stranger, false)
  assert(!get(stranger, hidden))
  assert(!freshView.me.saved.includes(hidden.id))
  assert(freshView.threads.some((t) => t.ad === hidden.id))
  post({ id: hidden.id })
  approve(hidden)
  assert(!get(stranger, hidden)) // Edits by old clients preserve privacy.
  post({ id: hidden.id, hideFromDialogues: false })
  approve(hidden)
  assert(get(stranger, hidden))
  assert(get(initiatedByOwner, hidden))
}
console.log(
  'Dialogue privacy: both directions, favorites, new chats and edits passed',
)

{
  const { state, viewer } = makeShowcase()
  const other = state.users[1]
  const adminUser = Object.assign(person(state, 'settings-admin'), {
    role: 'owner',
  })
  run(state, viewer, {
    op: 'notificationPreference',
    key: 'promo',
    enabled: true,
  })
  run(state, viewer, {
    op: 'notificationPreference',
    key: 'alerts',
    enabled: false,
  })
  assert.equal(viewer.promo, true)
  assert.equal(viewer.alerts, false)
  assert.throws(() =>
    run(state, viewer, {
      op: 'notificationPreference',
      key: 'role',
      enabled: true,
    }),
  )
  run(state, viewer, { op: 'saveMatchmaker', enabled: true })
  assert.equal(snapshot(state, viewer, false).me.savedMatchmaker, true)
  assert(
    !(
      'savedMatchmaker' in
      snapshot(state, adminUser, false).admin.users.find(
        (p) => p.id === viewer.id,
      )
    ),
  )
  state.orders.push(
    {
      uid: viewer.uid,
      plan: 'base',
      created: 1,
      status: 'paid',
      url: 'https://example.test/secret',
    },
    { uid: other.uid, plan: 'premium', created: 2, status: 'paid' },
    { uid: viewer.uid, plan: 'base', created: 3, status: 'pending' },
  )
  const history = snapshot(state, viewer, false).paymentHistory
  assert.deepEqual(
    history.map(({ created }) => created),
    [1],
  )
  assert(!('url' in history[0]))
  run(state, viewer, { op: 'saveMatchmaker', enabled: false })
  assert.equal(snapshot(state, viewer, false).me.savedMatchmaker, false)
}
console.log(
  'Member profile: notification preferences, private saved service, read-only payment history passed',
)

{
  const { state, viewer } = makeShowcase()
  const member = (uid, role, fields) =>
    Object.assign(person(state, uid), { role, ...fields })
  const owner = member('911', 'owner')
  const admin = member('912', 'admin')
  const moderator = member('913', 'mod')
  const demoted = member('914', 'mod')
  member('915', 'user')
  member('916', 'mod', { alerts: false })
  member('917', 'admin', { banned: true })
  member('web-918', 'mod')
  const post = {
    op: 'post',
    title: 'Private draft headline',
    body: 'Private draft body',
    goals: ['Общение'],
    country: 'Россия',
    city: 'Москва',
  }

  run(state, viewer, post, false)
  const ad = state.ads.at(-1)
  assert.equal(ad.status, 'pending')
  const first = state.jobs.filter((j) => j.kind === listingReviewNotice)
  assert.deepEqual(first.map((j) => j.uid), [owner.uid, admin.uid, moderator.uid, demoted.uid])
  assert(first.every((j) => j.listingId === ad.id && !j.text.includes('Private')))
  assert(first.every((j) => j.listingRevision === ad.revision))
  assert.equal(new Set(first.map((j) => j.key)).size, first.length)

  // A queued notification for a replaced listing is not sent.
  run(state, viewer, { ...post, id: ad.id, title: 'Updated' }, true)
  demoted.role = 'user'
  const delivered = []
  while (state.jobs.some((j) => j.status === 'waiting')) {
    const job = claimNotification(state, Date.now() + 1000, new Set([owner.uid]))
    if (job) {
      delivered.push(job)
      job.status = 'sent'
    }
  }
  assert(first.every((j) => j.status === 'failed'))
  assert.deepEqual(delivered.map((j) => j.uid), [owner.uid, admin.uid, moderator.uid])
  assert(delivered.every((j) => j.listingRevision === ad.revision && j.text.includes('повторной')))
  console.log('Pending listing notifications only reach current admins and moderators')
}
