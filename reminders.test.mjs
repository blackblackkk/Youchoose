import assert from 'node:assert/strict'
import { day, entryReminder, fresh, person, run } from './dist/core.js'
import {
  claimNotification, command, connectedBotName, deliver,
  initializeEntryReminders, reminders,
} from './bot.mjs'

const outbound = []
globalThis.fetch = async (target, options) => {
  assert.equal(new URL(target).hostname, 'api.telegram.org')
  assert(new URL(target).pathname.endsWith('/sendMessage'))
  outbound.push(JSON.parse(options.body))
  return Response.json({ ok: true, result: true })
}
const start = (sex, uid = '12345') => {
  const s = fresh(), u = person(s, uid)
  run(s, u, { op: 'beginEntry', sex, adult: true, consent: true }, false)
  const due = u.firstEntry + (sex === 'w' ? 600000 : day)
  assert.equal(u.entryReminderAt, due)
  return { s, u, due }
}

for (const sex of ['w', 'm']) {
  const { s, u, due } = start(sex)
  reminders(s, due - 1)
  assert.equal(s.jobs.length, 0)
  const restarted = JSON.parse(JSON.stringify(s))
  reminders(restarted, due)
  reminders(restarted, due + 30000)
  assert.equal(restarted.jobs.length, 1)
  assert.equal(restarted.jobs[0].kind, entryReminder)
  assert.equal(claimNotification(restarted, due - 1), undefined)
  if (sex === 'm') restarted.subscriptionSupport = 'CurrentManager'
  const job = claimNotification(restarted, due)
  await deliver(job)
  const body = outbound.pop()
  assert.equal(body.chat_id, u.uid)
  const buttons = body.reply_markup.inline_keyboard.flat()
  assert.equal(buttons.length, 1)
  const link = new URL(buttons[0].url)
  assert.equal(link.origin, 'https://t.me')
  if (sex === 'w') {
    assert.match(body.text, /пройди верификацию/)
    assert.doesNotMatch(body.text, /последний шаг/)
    assert.equal(buttons[0].text, 'Продолжить верификацию')
    assert.equal(link.pathname, '/' + connectedBotName)
    assert.equal(link.searchParams.get('start'), 'verify')
  } else {
    assert.match(body.text, /Твоя регистрация почти завершена/)
    assert.match(body.text, /подписку у менеджера/)
    assert.equal(buttons[0].text, 'Написать менеджеру')
    assert.equal(link.pathname, '/CurrentManager')
    assert(link.searchParams.get('text').includes(u.paymentCode))
    assert.match(link.searchParams.get('text'), /Хочу оплатить подписку You Found/)
  }
  assert.equal(claimNotification(restarted, due + 121000), undefined)
  assert.equal(restarted.jobs[0].status, 'failed')
  for (const change of [
    (s, u) => command(s, u.uid, '/off'),
    (s, u) => { u.banned = true },
    (s, u) => run(s, u, { op: 'changeEntry' }),
    (s, u) => { u.role = 'mod' },
    (s, u) => {
      if (sex === 'w') {
        u.photo = 'fixture'
        run(s, u, { op: 'profile', consent: true, task: 'synthetic video' })
      } else {
        const owner = Object.assign(person(s, '444'), { role: 'owner' })
        run(s, owner, { op: 'grant', plan: 'base', id: u.id, days: 30 })
      }
    },
  ]) {
    for (const afterQueue of [false, true]) {
      const fixture = start(sex)
      if (afterQueue) reminders(fixture.s, fixture.due)
      change(fixture.s, fixture.u)
      reminders(fixture.s, fixture.due)
      assert.equal(claimNotification(fixture.s, fixture.due), undefined)
    }
  }
  const web = start(sex, 'web-12345')
  reminders(web.s, web.due)
  assert.equal(web.s.jobs.length, 0)
  for (const offset of [-1, 1]) {
    const current = start(sex)
    delete current.u.entryReminderAt
    initializeEntryReminders(current.s, current.due + offset)
    reminders(current.s, current.due + 10)
    assert.equal(current.s.jobs.length, Number(offset < 0))
  }
}
console.log('Registration reminders: 10 min/24h, delivery buttons, restart, duplicate prevention, opt-out and cancellation passed')
