import assert from 'node:assert/strict'
import { day, fresh, person, run } from './dist/core.js'
import { handleUpdate, isSubscribed, channelAccess, claimNotification } from './bot.mjs'

const s = fresh()
const tx = async (f) => f(s)
const user = { id: 1234 }
const chat = { id: user.id, type: 'private' }
const message = (text) => ({ message: { chat, from: user, text } })
const callback = {
  callback_query: {
    id: 'retry',
    from: user,
    message: { chat },
    data: 'check_channel',
  },
}
let status = 'left'
const sent = []
let requests = 0
globalThis.fetch = async (target, options) => {
  const method = new URL(target).pathname.split('/').pop()
  if (method === 'getChatMember') {
    requests++
    assert.deepEqual(JSON.parse(options.body), {
      chat_id: '@youfounddating',
      user_id: user.id,
    })
    if (status === 'error') return Response.json({ ok: false, error_code: 403 })
    return Response.json({ ok: true, result: { status, user } })
  }
  const body =
    options.body instanceof FormData ? options.body : JSON.parse(options.body)
  sent.push({ method, body })
  return Response.json({ ok: true, result: true })
}
for (const status of ['administrator', 'creator', 'member'])
  assert(isSubscribed({ status }))
for (const status of ['left', 'kicked', 'restricted', null])
  assert(!isSubscribed({ status }))
assert(isSubscribed({ status: 'restricted', is_member: true }))
await handleUpdate(message('/start'), tx)
assert.equal(s.users.length, 0)
const invite = sent.pop().body
assert.equal(invite.parse_mode, 'HTML')
assert.equal(invite.link_preview_options.is_disabled, true)
assert.ok(
  invite.text.includes(
    '<a href="https://t.me/youfounddating">@youfounddating</a>',
  ),
)
assert.ok(invite.text.includes('<b>«Проверить подписку»</b>'))
assert.equal(
  invite.reply_markup.inline_keyboard[0][0].url,
  'https://t.me/youfounddating',
)
assert.equal(
  invite.reply_markup.inline_keyboard[1][0].callback_data,
  callback.callback_query.data,
)
await handleUpdate(message('/news'), tx)
assert.equal(s.users.length, 0)
await handleUpdate(callback, tx)
assert.equal(sent.at(-1).method, 'answerCallbackQuery')
assert.equal(sent.at(-1).body.show_alert, true)
assert.equal(s.users.length, 0)
status = 'member'
await handleUpdate(callback, tx)
assert.equal(sent.at(-1).method, 'sendPhoto')
assert.equal(sent.at(-2).body.show_alert, false)
assert.equal(s.users.length, 1)
Object.assign(s.users[0], { sex: 'm', firstEntry: Date.now() })
await handleUpdate(message('/status'), tx)
const info = sent.at(-1).body
const paymentCode = s.users[0].paymentCode
assert(info.text.includes(paymentCode))
const buttons = info.reply_markup.inline_keyboard
assert.equal(buttons[0][0].copy_text.text, paymentCode)
const destination = new URL(buttons[1][0].url)
assert.equal(destination.pathname, '/YouFoundsupport')
assert(destination.searchParams.get('text').includes(paymentCode))
assert.match(info.text, /1 месяц · \$70/)
assert.match(info.text, /3 месяца · \$120/)
{
  const state = fresh()
  const woman = person(state, String(user.id))
  const ask = async (command = '/status') => {
    await handleUpdate(message(command), async (f) => f(state))
    return sent.at(-1).body
  }
  run(state, woman, { op: 'beginEntry', adult: true, sex: 'w', consent: true })
  assert.match((await ask()).text, /фото/)
  woman.photo = 'fixture'
  run(state, woman, { op: 'profile', consent: true, task: 'synthetic video' })
  assert.match((await ask()).text, /на проверке/)
  const admin = Object.assign(person(state, '7788'), { role: 'admin' })
  run(state, admin, { op: 'verify', id: woman.id, revision: woman.revision, accept: true })
  const offer = await ask('/start')
  assert.match(offer.text, /1 месяц · \$30/)
  assert.doesNotMatch(offer.text, /\$70|\$120|3 месяца/)
  assert.match(offer.text, /промокод/)
  const link = new URL(offer.reply_markup.inline_keyboard[1][0].url)
  assert.match(link.searchParams.get('text'), /30 дней.*\$30/)
  assert(link.searchParams.get('text').includes(woman.paymentCode))
  run(state, woman, { op: 'paymentOpened' })
  const notice = claimNotification(state, Date.now() + 1000)
  assert.equal(notice.accessRequestId, woman.id)
  assert.equal(notice.uid, admin.uid)
  assert.equal(notice.applicantButton.url, 'tg://user?id=' + woman.uid)
  run(state, admin, {
    op: 'approveAccessRequest', id: woman.id, requestAt: woman.accessRequestedAt,
    paymentConfirmed: true, days: 30,
  })
  assert.match((await ask()).text, /заполнить анкету/)
  delete woman.firstEntry
  assert.match((await ask()).text, /Доступ активен/)
  woman.base = Date.now() - day
  const renewal = await ask()
  assert.match(renewal.text, /1 месяц · \$30/)
  assert.match(new URL(renewal.reply_markup.inline_keyboard[1][0].url).searchParams.get('text'), /продлить/)
  run(state, woman, { op: 'paymentOpened' })
  woman.status = 'rejected'
  assert.equal(claimNotification(state, Date.now() + 1000), undefined)
  assert.doesNotMatch((await ask()).text, /\$30/)
  console.log('Women’s Telegram subscription: verification, manager link, approval, renewal and stale notices passed')
}
const before = requests
assert.equal(await channelAccess(user.id, true), 'member')
assert.equal(requests, before)
status = 'left'
await handleUpdate(
  {
    chat_member: {
      chat: { username: 'youfounddating' },
      new_chat_member: { user, status },
    },
  },
  tx,
)
assert.equal(await channelAccess(user.id, true), 'required')
await handleUpdate(message('/status'), tx)
assert.equal(sent.at(-1).body.text, invite.text)
status = 'error'
await handleUpdate(message('/start'), tx)
assert.match(sent.at(-1).body.text, /не удалось/)
s.users[0].alerts = true
await handleUpdate(message('/off'), tx)
assert.equal(s.users[0].alerts, false)
const count = sent.length
await handleUpdate(
  { callback_query: { ...callback.callback_query, from: { id: 5 } } },
  tx,
)
assert.equal(sent.length, count)
console.log(
  'Channel gate: start, private callbacks, join, leave, unavailable API and /off passed',
)

{
  const staff = s.users[0]
  staff.role = 'mod'
  const subject = Object.assign(person(s, '444444'), { status: 'pending' })
  const open = () => handleUpdate(message('/start applicant_' + subject.id), tx)
  status = 'member'
  await open()
  const card = sent.at(-1).body
  assert.equal(card.chat_id, String(user.id))
  assert.equal(card.protect_content, true)
  assert.equal(card.reply_markup.inline_keyboard[0][0].url, 'tg://user?id=444444')
  staff.role = 'user'
  await open()
  assert(!sent.at(-1).body.reply_markup)
  staff.role = 'admin'
  subject.status = 'approved'
  await open()
  assert(!sent.at(-1).body.reply_markup)
  console.log('Private application deep link rechecks role and pending status')
}
