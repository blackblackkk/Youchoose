import { readFileSync } from 'node:fs'
import {
  person,
  active,
  notify,
  day,
  canNotify,
  isStaffNotice,
} from './dist/core.js'
const welcome =
  'YouChoose · 18+\n\nРазмещайте объявления и знакомьтесь по всему миру.'
const logo = new Blob(
  [readFileSync(new URL('./dist/youchoose.jpg', import.meta.url))],
  { type: 'image/jpeg' },
)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const url = process.env.ORIGIN + '/mini',
  button = { text: 'Открыть', web_app: { url } }
const commands = Object.entries({
  start: 'Открыть YouChoose',
  status: 'Статус доступа',
  on: 'Сервисные уведомления',
  news: 'Подписаться на новости и акции',
  off: 'Выключить все уведомления',
  id: 'Мой ID',
}).map(([command, description]) => ({ command, description }))
async function api(method, body) {
  const res = await fetch(
    'https://api.telegram.org/bot' + process.env.BOT_TOKEN + '/' + method,
    {
      method: 'POST',
      headers:
        body instanceof FormData ? {} : { 'Content-Type': 'application/json' },
      body: body instanceof FormData ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(45000),
    },
  )
  const v = await res.json()
  if (!v.ok)
    throw Object.assign(Error('Telegram'), { delay: v.parameters?.retry_after })
  return v.result
}
export function command(s, uid, text) {
  const u = person(s, uid),
    cmd = text.split(/[ @]/)[0]
  if (cmd === '/start') return welcome
  if (cmd === '/id') return 'Telegram ID · ' + uid
  if (cmd === '/off') {
    u.alerts = u.promo = false
    return 'Все уведомления отключены.'
  }
  if (cmd === '/news') {
    u.promo = true
    return 'Новости и акции включены. Отписаться можно через /off.'
  }
  if (cmd === '/on') {
    u.alerts = true
    return 'Сервисные уведомления включены.'
  }
  if (cmd === '/status')
    return u.draft
      ? 'Анкета сохранена. Откройте профиль и завершите видеопроверку.'
      : active(u)
        ? 'Доступ активен.'
        : u.status === 'pending'
          ? 'Анкета на проверке.'
          : 'Проверьте статус в профиле.'
  return 'YouChoose · 18+\n\nРазмещайте объявления и знакомьтесь по всему миру. Отклик сразу открывает личный чат. Заполните анкету, затем пройдите видеопроверку.\n\n/on — уведомления об откликах и проверке\n/news — получать новости и акции\n/off — отключить всё'
}
export function welcomeMessage(uid) {
  const form = new FormData()
  form.set('chat_id', uid)
  form.set('photo', logo, 'youchoose.jpg')
  form.set('caption', welcome)
  form.set('reply_markup', JSON.stringify({ inline_keyboard: [[button]] }))
  return form
}
async function deliver(j) {
  if (j.welcome) return api('sendPhoto', welcomeMessage(j.uid))
  const media = { photo: 'photo', video: 'video', gif: 'animation' }[j.type],
    buttons = [[button]]
  if (j.link) buttons.unshift([{ text: j.label || 'Подробнее', url: j.link }])
  const data = { chat_id: j.uid, reply_markup: { inline_keyboard: buttons } }
  if (j.media && media)
    return api('send' + media[0].toUpperCase() + media.slice(1), {
      ...data,
      [media]: j.media,
      caption: j.text,
    })
  return api('sendMessage', { ...data, text: j.text })
}
export function claimNotification(
  s,
  now = Date.now(),
  owners = new Set((process.env.ADMIN_IDS || '').split(',')),
) {
  const claimed = s.jobs.find(
    (j) =>
      j.at <= now &&
      (j.status === 'waiting' ||
        (j.status === 'sending' && j.started < now - 120000)),
  )
  if (!claimed) return
  const u = s.users.find((u) => u.uid === claimed.uid)
  if (
    !canNotify(u, claimed.kind) ||
    (isStaffNotice(claimed.kind) &&
      ((u.role === 'owner' && !owners.has(u.uid)) ||
        claimed.status === 'sending'))
  ) {
    // Telegram may already have delivered an abandoned staff notification claim.
    // Retry only confirmed rate limits (queued again by the sender), not uncertain sends.
    claimed.status = 'failed'
    return
  }
  claimed.started = now
  claimed.status = 'sending'
  return claimed
}
export async function startBot(tx) {
  const me = await api('getMe', {})
  if (/^[A-Za-z0-9_]{5,32}$/.test(me?.username || ''))
    console.info('YouChoose is connected to Telegram bot @' + me.username)
  if ((await api('getWebhookInfo', {})).url)
    throw Error('Webhook already configured')
  await api('setMyCommands', { commands })
  await api('setChatMenuButton', {
    menu_button: { type: 'web_app', ...button },
  })
  console.info('YouChoose launch menu configured: ' + button.text)
  let offset = 0
  async function poll() {
    for (;;)
      try {
        for (const update of await api('getUpdates', {
          offset,
          timeout: 30,
          allowed_updates: ['message'],
        })) {
          const m = update.message
          if (m?.chat.type === 'private' && m.text && m.from.id === m.chat.id) {
            const uid = String(m.from.id)
            await deliver({
              uid,
              welcome: m.text.split(/[ @]/)[0] === '/start',
              text: await tx((s) => command(s, uid, m.text)),
            }).catch(() => {})
          }
          offset = update.update_id + 1
        }
      } catch {
        await wait(5000)
      }
  }
  poll()
  for (;;)
    try {
      const job = await tx((s) => claimNotification(s))
      if (!job) {
        await wait(4000)
        continue
      }
      let status = 'sent',
        delay = 0
      try {
        await deliver(job)
      } catch (e) {
        delay = e.delay || 0
        status = delay ? 'waiting' : 'failed'
      }
      await tx((s) => {
        const j = s.jobs.find((j) => j.id === job.id)
        if (j) {
          j.status = status
          j.at = Date.now() + delay * 1000
        }
      })
      await wait(delay * 1000 + 100)
    } catch {
      await wait(3000)
    }
}
export function reminders(s) {
  for (const u of s.users)
    for (const plan of ['base', 'premium']) {
      const left = Math.ceil((u[plan] - Date.now()) / day)
      if ([1, 3].includes(left))
        notify(
          s,
          u,
          (plan === 'base' ? 'Основной доступ' : 'Premium') +
            ' заканчивается ' +
            new Date(u[plan]).toISOString().slice(0, 10),
          'service',
          u.id + plan + u[plan] + left,
        )
    }
  for (const a of s.ads)
    if (a.status === 'approved' && a.until < Date.now())
      notify(
        s,
        s.users.find((u) => u.id === a.owner),
        'Срок объявления истёк.',
        'service',
        a.id + a.until,
      )
}
