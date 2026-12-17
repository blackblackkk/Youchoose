import assert from 'node:assert/strict'
import { fresh } from './dist/core.js'
import { handleUpdate, isSubscribed, channelAccess } from './bot.mjs'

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
  const { person } = await import('./dist/core.js')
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
