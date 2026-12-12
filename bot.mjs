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
async function api(method, body, timeout = 45000) {
  const res = await fetch(
    'https://api.telegram.org/bot' + process.env.BOT_TOKEN + '/' + method,
    {
      method: 'POST',
      headers:
        body instanceof FormData ? {} : { 'Content-Type': 'application/json' },
      body: body instanceof FormData ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    },
  )
  const v = await res.json()
  if (!v.ok)
    throw Object.assign(Error('Telegram'), {
      code: Number(v.error_code) || res.status,
      delay: v.parameters?.retry_after,
    })
  return v.result
}
const channel = '@YouChooseone'
const channelUrl = 'https://t.me/YouChooseone'
const retryAction = 'check_channel'
const membership = new Map()
const pendingChecks = new Map()
const unavailable =
  'Пока не удалось проверить подписку. Попробуйте ещё раз чуть позже.'

export function isSubscribed(member) {
  return (
    ['creator', 'administrator', 'member'].includes(member?.status) ||
    (member?.status === 'restricted' && member.is_member === true)
  )
}

// Only background refreshes may reuse a recent successful check. Never trust a client-supplied ID.
export async function channelAccess(uid, allowCached = false) {
  const id = Number(uid)
  if (!Number.isSafeInteger(id) || id <= 0) return 'unavailable'
  if (allowCached && membership.get(id) > Date.now()) return 'member'
  if (pendingChecks.has(id)) return pendingChecks.get(id)
  membership.delete(id)
  const check = api('getChatMember', { chat_id: channel, user_id: id }, 5500)
    .then((member) => {
      if (member?.user?.id !== id || !member.status) return 'unavailable'
      if (!isSubscribed(member)) return 'required'
      if (pendingChecks.get(id) !== check) return 'unavailable'
      if (membership.size >= 10000)
        membership.delete(membership.keys().next().value)
      membership.set(id, Date.now() + 20000)
      return 'member'
    })
    .catch(() => 'unavailable')
    .finally(() => {
      if (pendingChecks.get(id) === check) pendingChecks.delete(id)
    })
  pendingChecks.set(id, check)
  return check
}
function reportChannelAccess(member) {
  const ready = ['administrator', 'creator'].includes(member?.status)
  console.info(
    'YouChoose channel check: ' +
      (ready ? 'admin ready' : 'admin access not confirmed'),
  )
}
function invite(uid, state) {
  return api('sendMessage', {
    chat_id: uid,
    parse_mode: 'HTML',
    link_preview_options: { is_disabled: true },
    text:
      '<b>YouChoose · 18+</b>\n\n' +
      (state === 'required'
        ? `Чтобы войти, подпишитесь на наш канал <a href="${channelUrl}">${channel}</a>.\n\n` +
          'Затем вернитесь в бот и нажмите <b>«Проверить подписку»</b>.'
        : unavailable),
    reply_markup: {
      inline_keyboard: [
        [{ text: 'Подписаться на канал', url: channelUrl }],
        [{ text: 'Проверить подписку', callback_data: retryAction }],
      ],
    },
  })
}

export async function handleUpdate(update, tx) {
  const change = update.chat_member || update.my_chat_member
  if (change) {
    if (change.chat?.username?.toLowerCase() !== channel.slice(1).toLowerCase())
      return
    if (update.my_chat_member) {
      membership.clear()
      pendingChecks.clear()
      reportChannelAccess(change.new_chat_member)
    } else {
      const id = change.new_chat_member?.user?.id
      membership.delete(id)
      pendingChecks.delete(id)
    }
    return
  }
  const callback = update.callback_query
  const m = callback ? callback.message : update.message
  const from = callback ? callback.from : m?.from
  if (m?.chat?.type !== 'private' || !from?.id || from.id !== m.chat.id) return
  if (callback ? callback.data !== retryAction : !m.text) return
  const uid = String(from.id)
  const text = callback ? '/start' : m.text
  const cmd = text.split(/[ @]/)[0]
  if (cmd === '/off') {
    return api('sendMessage', {
      chat_id: uid,
      text: await tx((s) => command(s, uid, text)),
    })
  }
  const state = await channelAccess(uid)
  if (callback) {
    const notice =
      state === 'member'
        ? 'Подписка подтверждена'
        : state === 'required'
          ? 'Подписка пока не найдена. Подпишитесь на канал и повторите проверку.'
          : unavailable
    await api(
      'answerCallbackQuery',
      {
        callback_query_id: callback.id,
        text: notice,
        show_alert: state !== 'member',
      },
      3000,
    ).catch(() => {})
    if (state !== 'member') return
  }
  if (state !== 'member') return invite(uid, state)
  await deliver({
    uid,
    welcome: cmd === '/start',
    text: await tx((s) => command(s, uid, text)),
  })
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
async function configure(method, body) {
  for (;;) {
    try {
      return await api(method, body, 10000)
    } catch (error) {
      console.warn(
        'YouChoose Telegram setup: ' +
          method +
          ' failed (' +
          (error.code || 'network') +
          '), retrying',
      )
      await wait(Math.max(30, Number(error.delay) || 0) * 1000)
    }
  }
}
export async function startBot(tx) {
  const me = await configure('getMe', {})
  if (/^[A-Za-z0-9_]{5,32}$/.test(me?.username || ''))
    console.info('YouChoose is connected to Telegram bot @' + me.username)
  api('getChatMember', { chat_id: channel, user_id: me.id }, 5500)
    .then(reportChannelAccess)
    .catch((error) =>
      console.warn(
        'YouChoose channel check: request failed (' +
          (error.code || 'network') +
          ')',
      ),
    )
  while ((await configure('getWebhookInfo', {})).url) {
    console.warn('YouChoose Telegram setup: existing webhook, polling paused')
    await wait(60000)
  }
  // Bot settings are independent of receiving messages.
  void configure('setMyCommands', { commands })
  void configure('setChatMenuButton', {
    menu_button: { type: 'web_app', ...button },
  }).then(() =>
    console.info('YouChoose launch menu configured: ' + button.text),
  )
  console.info('YouChoose Telegram polling started')
  let offset = 0
  async function poll() {
    for (;;)
      try {
        for (const update of await api('getUpdates', {
          offset,
          timeout: 30,
          allowed_updates: [
            'message',
            'callback_query',
            'chat_member',
            'my_chat_member',
          ],
        })) {
          await handleUpdate(update, tx).catch(() =>
            console.warn('Could not handle Telegram update'),
          )
          offset = update.update_id + 1
        }
      } catch (error) {
        console.warn(
          'YouChoose polling error (' + (error.code || 'network') + ')',
        )
        await wait(Math.max(5, Number(error.delay) || 0) * 1000)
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
