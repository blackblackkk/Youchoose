import { attachTech } from './tech-refs.mjs'
import { recordBotEvent, recordEvent } from './activity.mjs'
import { issueCode } from './login-code.mjs'
import { createHash, randomInt, randomUUID } from 'node:crypto'
import { normalizeMedia, savePhoto } from './media.mjs'
import { readFileSync } from 'node:fs'
import {
  botName,
  channel,
  channelUrl,
  brand,
  person,
  run,
  check,
  attachReferral,
  active,
  entryStep,
  entryReminder,
  entryDelay,
  paymentLink,
  baseOptions,
  subscriptionSupport,
  ensurePaymentCode,
  notify,
  day,
  canNotify,
  isStaffNotice,
  accessRequestNotice,
  reviewApplicant,
  listingReviewNotice,
} from './dist/core.js'
const welcome =
  'You Found · 18+\n\nРазмещайте объявления и знакомьтесь по всему миру.'
const logo = new Blob(
  [readFileSync(new URL('./dist/youfound.jpg', import.meta.url))],
  { type: 'image/jpeg' },
)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const previousBot = 'YouChooseAp_bot'
// Keep links pointing at the server's actual bot during the token change.
export let connectedBotName = botName
export function resolveBotName(username) {
  return [botName, previousBot].find(
    name => name.toLowerCase() === username?.toLowerCase(),
  )
}
const publicOrigin = process.env.ORIGIN === 'https://youchoose-club.onrender.com'
  ? 'https://youfound.in'
  : process.env.ORIGIN
const url = publicOrigin + '/mini',
  button = { text: 'Открыть', web_app: { url } }
const commands = Object.entries({
  start: 'Открыть You Found',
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
      // Never log raw API responses, user IDs, or credential-bearing URLs.
      reason: [
        'chat not found',
        'bot is not a member',
        'bot was kicked',
        'chat_admin_required',
        'not enough rights',
        'member list is inaccessible',
        'user not found',
        'participant_id_invalid',
        'user_id_invalid',
      ].find((label) => String(v.description).toLowerCase().includes(label)),
    })
  return v.result
}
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
    'You Found channel check: ' +
      (ready ? 'admin ready' : 'admin access not confirmed'),
  )
}
function invite(uid, state) {
  return api('sendMessage', {
    chat_id: uid,
    parse_mode: 'HTML',
    link_preview_options: { is_disabled: true },
    text:
      '<b>You Found · 18+</b>\n\n' +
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

async function telegramFile(file, limit) {
  check(
    file?.file_id && (!file.file_size || file.file_size <= limit),
    'Слишком большой файл',
  )
  const result = await api('getFile', { file_id: file.file_id }, 10000)
  check(
    /^[\w/-]+\.[a-z0-9]+$/i.test(result.file_path) &&
      (!result.file_size || result.file_size <= limit),
  )
  const response = await fetch(
    'https://api.telegram.org/file/bot' +
      process.env.BOT_TOKEN +
      '/' +
      result.file_path,
    { signal: AbortSignal.timeout(15000), redirect: 'error' },
  )
  check(response.ok && +response.headers.get('content-length') <= limit)
  const chunks = []
  let total = 0
  for await (const part of response.body) {
    total += part.length
    check(total <= limit)
    chunks.push(part)
  }
  return Buffer.concat(chunks)
}
const photoPrompt =
  'Пришлите одно своё фото как фотографию, без пересылки. После одобрения оно станет аватаром и будет видно участникам. Затем я пришлю задание для видеокружка.'
const validDraft = (u) =>
  u &&
  !u.banned &&
  u.status !== 'pending' &&
  u.draft?.sex === 'w' &&
  u.draft.ticket &&
  (u.firstEntry ? entryStep(u) === 'media' : u.draft.answers)
async function reviewMedia(tx, uid, m) {
  const prior = await tx((s) => s.users.find((p) => p.uid === uid))
  if (!validDraft(prior))
    return prior?.status === 'pending'
      ? 'Анкета уже у модератора.'
      : 'Откройте You Found и перейдите к верификации. Для отправки фото и кружка сначала подтвердите согласие в приложении.'
  if (m.forward_origin || m.forward_date || m.via_bot || m.media_group_id)
    return 'Отправьте одно собственное фото или новый кружок без пересылки.'
  const photo = m.photo?.at(-1)
  if (photo) {
    if (photo.file_size > 4000000 || Math.min(photo.width, photo.height) < 200)
      return 'Пришлите чёткое фото от 200 пикселей по короткой стороне, до 4 МБ.'
    const task = [
      'Поверните голову вправо и моргните',
      'Поднимите два пальца рядом с лицом',
      'Коснитесь подбородка и улыбнитесь',
      'Поверните голову влево и улыбнитесь',
    ][randomInt(4)]
    await tx(async (s, db) => {
      const u = s.users.find((p) => p.uid === uid)
      check(validDraft(u) && u.draft.ticket === prior.draft.ticket)
      await recordEvent(db, uid, 'bot', 'photo')
      u.challenge = {
        task,
        at: Date.now(),
        bot: connectedBotName,
        photo: { file_id: photo.file_id, file_size: photo.file_size },
        token: randomUUID(),
        messageId: m.message_id,
      }
    })
    return (
      'Фото получено. Запишите в этом чате кружок на 5 секунд.\n\n' +
      task +
      '.\n\nЗадание действует 10 минут. Модератор увидит запись без звука.'
    )
  }
  const c = prior.challenge
  if (!currentPhoto(c)) return photoPrompt
  if (
    !Number.isInteger(m.video_note?.duration) ||
    m.video_note.duration < 4 ||
    m.video_note.duration > 10 ||
    m.message_id <= c.messageId ||
    m.date * 1000 < c.at - 1000
  )
    return 'Нужен новый видеокружок на 4–10 секунд. ' + c.task + '.'
  const image = await normalizeMedia(await telegramFile(c.photo, 4000000))
  const video = await normalizeMedia(
    await telegramFile(m.video_note, 9000000),
    true,
  )
  await tx(async (s, db) => {
    const u = s.users.find((p) => p.uid === uid)
    check(
      validDraft(u) &&
        u.challenge?.token === c.token &&
        Date.now() - c.at < 600000,
    )
    await savePhoto(db, u, image)
    await db.query(
      'INSERT INTO recordings VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET video=excluded.video',
      [u.id, video],
    )
    run(s, u, { op: 'profile', consent: true, task: c.task })
    await recordEvent(db, uid, 'bot', 'profile')
  })
  return 'Фото и кружок получены. Анкета отправлена на ручную проверку. Статус можно посмотреть в приложении.'
}

// Telegram file IDs are scoped to one bot. Finished reviews are stored in PostgreSQL.
function currentPhoto(challenge) {
  return challenge?.photo &&
    (challenge.bot || previousBot) === connectedBotName &&
    Date.now() - challenge.at < 600000
}

// tg://user links only work inside Telegram Bot API buttons. Never accept
// the target Telegram ID or the recipient from a deep-link payload.
function applicantProfileButton(applicant) {
  return { text: 'Профиль Telegram', url: 'tg://user?id=' + applicant.uid }
}
async function applicantCard(tx, uid, id) {
  const profile = await tx((s) => {
    const actor = s.users.find((p) => p.uid === uid)
    if (actor?.role === 'owner' && !process.env.ADMIN_IDS?.split(',').includes(uid)) return
    const applicant = reviewApplicant(s, actor, id)
    if (applicant) return applicantProfileButton(applicant)
  })
  const data = { chat_id: uid, protect_content: true }
  if (!profile)
    return api('sendMessage', { ...data, text: 'Заявка недоступна или уже обработана.' })
  try {
    return await api('sendMessage', {
      ...data,
      text: 'Профиль автора заявки',
      reply_markup: { inline_keyboard: [[profile]] },
    })
  } catch (error) {
    if (error.code !== 400) throw error
    return api('sendMessage', {
      ...data, text: 'Telegram не разрешил открыть профиль. Попросите участника написать в поддержку.',
    })
  }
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
  const media = !callback && (m.photo || m.video_note || m.video || m.document)
  if (callback ? callback.data !== retryAction : !m.text && !media) return
  const uid = String(from.id)
  const text = callback ? '/start' : m.text || ''
  const cmd = text.split(/[ @]/)[0]
  if (cmd === '/start' && text.includes(' yf_') && !from.is_bot)
    await tx((s, db) => attachTech(s, db, uid, text)).catch(() =>
      console.warn('Referral attribution unavailable'),
    )
  await recordBotEvent(tx, from, m, cmd, callback)
  if (cmd === '/off') {
    return api('sendMessage', {
      chat_id: uid,
      text: await tx((s) => command(s, uid, text)),
    })
  }
  if (cmd === '/start' && text.includes(' ref_'))
    await tx((s) => attachReferral(s, uid, text))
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
  const applicant = /^\/start applicant_([a-f0-9-]{36})$/i.exec(text)
  if (applicant) return applicantCard(tx, uid, applicant[1])
  if (media || cmd === '/start' || cmd === '/website')
    await tx((s) => {
      const account = s.users.find((p) => p.uid === uid)
      if (!account) return
      if (from.username) account.username = from.username
      else delete account.username
    })
  if (text === '/start website' || text === '/website') {
    const allowed = await tx((s) => {
      const user = s.users.find((p) => p.uid === uid)
      return (
        !process.env.ADMIN_IDS?.split(',').includes(uid) &&
        !user?.banned &&
        (!user || user.role === 'user')
      )
    })
    return api('sendMessage', {
      chat_id: uid,
      parse_mode: 'HTML',
      protect_content: true,
      text: allowed
        ? 'Код для входа в You Found\n\n<code>' +
          issueCode(uid) +
          '</code>\n\nВведите его только на ' +
          new URL(publicOrigin).hostname +
          ' в течение 5 минут. Никому не пересылайте код. Если вы не запрашивали вход, проигнорируйте сообщение.'
        : 'Для этого аккаунта вход по коду недоступен. Откройте Mini App.',
    })
  }
  if (media) {
    const reply = await reviewMedia(tx, uid, m).catch(
      () =>
        'Не удалось обработать файл. Отправьте своё фото и запишите новый кружок по заданию.',
    )
    return deliver({ uid, text: reply })
  }
  if (cmd === '/start' || cmd === '/status') {
    const next = await tx((s) => {
      const u = s.users.find((p) => p.uid === uid)
      if (!u || u.banned) return
      if (validDraft(u))
        return {
          text:
            currentPhoto(u.challenge)
              ? 'Запишите кружок на 5 секунд. ' +
                u.challenge.task +
                '. Для замены аватара отправьте новое фото.'
              : photoPrompt,
        }
      const step = entryStep(u)
      if (step === 'details')
        return { text: 'Осталось заполнить анкету, чтобы создать объявление.' }
      if (step === 'pending')
        return { text: 'Фото и кружок на проверке у модератора.' }
      if (step === 'consent')
        return {
          text: 'Пройдите верификацию повторно. Откройте приложение, чтобы увидеть причину и подтвердить согласие.',
        }
      if (
        step === 'payment' ||
        (u.sex === 'm' && u.status === 'approved' && !active(u))
      ) {
        const handle = subscriptionSupport(s)
        const code = ensurePaymentCode(s, u)
        const prices = baseOptions(s.settings).map(({ months, price }) =>
          (months === 1 ? '1 месяц' : '3 месяца') + ' · $' +
          price.toLocaleString('ru-RU', { maximumFractionDigits: 2 }),
        ).join('\n')
        return {
          text:
            'You Found · Оплата подписки\n\n' +
            prices +
            '\n\nВаш персональный код\n' +
            code +
            '\n\nСкопируйте код и отправьте его в поддержку @' +
            handle +
            ' в Telegram. После подтверждения оплаты администратор активирует подписку.\n\nКод для входа передавать нельзя.',
          paymentCode: code,
          link: paymentLink(handle, code, 'base', Boolean(u.base)),
          label: 'Написать в поддержку',
        }
      }
    })
    if (next) return deliver({ uid, ...next })
  }
  await deliver({
    uid,
    welcome: cmd === '/start',
    create: text === '/start create',
    text: await tx((s) => command(s, uid, text)),
  })
}

export function command(s, uid, text) {
  const u = person(s, uid),
    cmd = text.split(/[ @]/)[0]
  if (cmd === '/start') return welcome
  if (cmd === '/id') return 'Telegram ID · ' + uid
  if (cmd === '/off') {
    delete u.managerRequest
    delete u.managerReply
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
      ? 'Анкета сохранена. Откройте приложение, чтобы продолжить.'
      : active(u)
        ? 'Доступ активен.'
        : u.status === 'pending'
          ? 'Анкета на проверке.'
          : 'Проверьте статус в профиле.'
  return 'You Found · 18+\n\nРазмещайте объявления и знакомьтесь по всему миру. Отклик сразу открывает личный чат. Для регистрации нажмите «Создать объявление» в приложении.\n\n/on — уведомления об откликах и проверке\n/news — получать новости и акции\n/off — отключить всё'
}
export function welcomeMessage(uid, create = false) {
  const form = new FormData()
  form.set('chat_id', uid)
  form.set('photo', logo, 'youfound.jpg')
  form.set('caption', welcome)
  const open = create
    ? { ...button, web_app: { url: url + '?create=1' } }
    : button
  form.set('reply_markup', JSON.stringify({ inline_keyboard: [[open]] }))
  return form
}
export async function deliver(j) {
  if (j.kind === entryReminder)
    return api('sendMessage', {
      chat_id: j.uid,
      text: j.text,
      reply_markup: { inline_keyboard: [[{ text: j.label, url: j.link }]] },
    })
  if (j.welcome) return api('sendPhoto', welcomeMessage(j.uid, j.create))
  const media = { photo: 'photo', video: 'video', gif: 'animation' }[j.type],
    buttons = [[
      j.kind === accessRequestNotice
        ? {
            text: j.accessRequestId ? 'Открыть заявку' : 'Открыть заявки',
            web_app: { url: url + '?' + new URLSearchParams({
              review: 'access',
              ...(j.accessRequestId ? { request: j.accessRequestId, at: j.accessRequestAt } : {}),
            }) },
          }
        : j.kind === listingReviewNotice
          ? { text: 'Открыть объявления', web_app: { url: url + '?review=listings' } }
          : button,
    ]]
  if (j.link) buttons.unshift([{ text: j.label || 'Подробнее', url: j.link }])
  if (j.paymentCode)
    buttons.unshift([
      { text: 'Скопировать код', copy_text: { text: j.paymentCode } },
    ])
  const data = { chat_id: j.uid, reply_markup: { inline_keyboard: buttons } }
  if (j.applicantButton) {
    try {
      return await api('sendMessage', {
        ...data,
        text: j.text,
        protect_content: true,
        reply_markup: { inline_keyboard: [...buttons, [j.applicantButton]] },
      })
    } catch (error) {
      // A privacy restriction must not suppress the original review notice.
      if (error.code !== 400) throw error
    }
  }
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
    (claimed.kind === entryReminder &&
      (claimed.status === 'sending' || claimed.subject !== u.id ||
        claimed.step !== unfinishedStep(s, u) || claimed.startedAt !== u.firstEntry)) ||
    (claimed.kind === accessRequestNotice && claimed.accessRequestId &&
      !s.users.some((p) =>
        p.id === claimed.accessRequestId && !p.banned && p.role === 'user' &&
        p.sex === 'm' &&
        (p.accessRequestedAt || p.managerRequest) === claimed.accessRequestAt
      )) ||
    (claimed.kind === listingReviewNotice &&
      !s.ads.some((ad) =>
        ad.id === claimed.listingId &&
        ad.revision === claimed.listingRevision &&
        ad.status === 'pending'
      )) ||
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
  if (claimed.kind === entryReminder) {
    // Resolve the live support contact and personal code only at dispatch.
    if (claimed.step === 'media')
      return { ...claimed, label: 'Продолжить верификацию', link: 'https://t.me/' + connectedBotName + '?start=verify' }
    return {
      ...claimed,
      label: 'Написать менеджеру',
      link: paymentLink(subscriptionSupport(s), ensurePaymentCode(s, u), 'base', false),
    }
  }
  const subject = claimed.accessRequestId || claimed.profileRequestId
  if (subject && (u.role !== 'owner' || owners.has(u.uid))) {
    const p = reviewApplicant(s, u, subject)
    if (p && (claimed.accessRequestId || p.revision === claimed.profileRevision))
      return { ...claimed, applicantButton: applicantProfileButton(p) }
  }
  return claimed
}
async function configure(method, body) {
  for (;;) {
    try {
      return await api(method, body, 10000)
    } catch (error) {
      console.warn(
        'You Found Telegram setup: ' +
          method +
          ' failed (' +
          (error.code || 'network') +
          '), retrying',
      )
      await wait(Math.max(30, Number(error.delay) || 0) * 1000)
    }
  }
}
async function checkChannelSetup(user_id) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const member = await api(
        'getChatMember',
        { chat_id: channel, user_id },
        5500,
      )
      reportChannelAccess(member)
      return
    } catch (error) {
      console.warn(
        'You Found channel check: request failed (' +
          (error.code || 'network') +
          ', ' +
          (error.reason || 'unknown') +
          ')',
      )
      if (attempt || error.code === 403) return
      await wait(Math.max(8, Number(error.delay) || 0) * 1000)
    }
  }
}

// Run each branding update once on our bot. Never hold a database lock across a Telegram call.
export async function applyBrand(me, tx) {
  if (me.username?.toLowerCase() !== botName.toLowerCase()) return
  const version = 'youfound-v1-' + me.id
  const done = await tx((s) =>
    s.botBrand?.version === version ? s.botBrand : {},
  )
  for (const [part, update] of Object.entries({
    async name() {
      for (const language_code of ['', 'ru', 'en']) {
        const { name } = await api('getMyName', { language_code }, 10000)
        if (name === brand || (language_code && !name)) continue
        await api('setMyName', { name: brand, language_code }, 10000)
      }
      const result = await api('getMyName', { language_code: '' }, 10000)
      if (result.name !== brand) throw Error()
    },
    async avatar() {
      const file = readFileSync(
        new URL('./dist/youfound-avatar.jpg', import.meta.url),
      )
      const form = new FormData()
      form.set(
        'photo',
        JSON.stringify({ type: 'static', photo: 'attach://avatar' }),
      )
      form.set(
        'avatar',
        new Blob([file], { type: 'image/jpeg' }),
        'youfound-avatar.jpg',
      )
      if ((await api('setMyProfilePhoto', form, 20000)) !== true) throw Error()
    },
    async descriptions() {
      for (const language_code of ['', 'ru', 'en']) {
        for (const [suffix, field] of [
          ['Description', 'description'],
          ['ShortDescription', 'short_description'],
        ]) {
          const info = await api('getMy' + suffix, { language_code }, 10000)
          const current = info[field]
          if (!current) continue
          const next = current
            .replace(/\bYouChooseAp_bot\b/gi, botName)
            .replace(/\bYouChooseone\b/gi, channel.slice(1))
            .replace(/(?<![@/])\bYouChoose\b(?!-|\.[a-z])/gi, brand)
          if (current !== next)
            await api('setMy' + suffix, { language_code, [field]: next }, 10000)
        }
      }
    },
  })) {
    if (done[part]) continue
    try {
      await update()
      await tx((s) => {
        if (s.botBrand?.version !== version) s.botBrand = { version }
        s.botBrand[part] = true
      })
      console.info(brand + ' branding: ' + part + ' ready')
    } catch (error) {
      console.warn(
        brand +
          ' branding: ' +
          part +
          ' failed (' +
          (error.code || 'network or verification') +
          ')',
      )
    }
  }
}

// One short-lived, owner-requested sandbox enrolment. Existing private bot
// commands are only a lookup hint. Confirm the current identity with Telegram.
export async function invitedTester(tx) {
  if (Date.now() > Date.parse('2026-12-26T20:59:59Z')) return
  const invited = '7f83474eb691d5f5f09239777fd02cb8d1bebeff6dca94384ba0f0302164fff8'
  const { rows } = await tx.query(
    `SELECT DISTINCT uid FROM yf_events WHERE channel='bot' AND handle IS NOT NULL
       AND encode(sha256(convert_to(lower(handle),'UTF8')),'hex')=$1 LIMIT 2`,
    [invited],
  )
  if (rows.length !== 1 || !/^[1-9]\d{3,15}$/.test(rows[0].uid)) return
  const uid = rows[0].uid
  const chat = await api('getChat', { chat_id: uid }, 6000)
  if (chat?.type !== 'private' || String(chat.id) !== uid || !Number.isSafeInteger(chat.id) || !chat.username) return
  if (createHash('sha256').update(chat.username.toLowerCase()).digest('hex') !== invited) return
  return { type: 'private', id: chat.id, username: chat.username }
}

export async function startBot(tx) {
  const me = await configure('getMe', {})
  const verified = resolveBotName(me?.username)
  if (!verified) {
    console.error('You Found Telegram setup: unexpected bot, check BOT_TOKEN')
    return
  }
  connectedBotName = verified
  console.info('You Found is connected to Telegram bot @' + verified)
  void checkChannelSetup(me.id)
  void applyBrand(me, tx).catch(() =>
    console.warn('You Found branding: storage unavailable'),
  )
  while ((await configure('getWebhookInfo', {})).url) {
    console.warn('You Found Telegram setup: existing webhook, polling paused')
    await wait(60000)
  }
  // Bot settings are independent of receiving messages.
  void configure('setMyCommands', { commands })
  void configure('setChatMenuButton', {
    menu_button: { type: 'web_app', ...button },
  }).then(() =>
    console.info('You Found launch menu configured: ' + button.text),
  )
  console.info('You Found Telegram polling started')
  let offset = 0, connected = false
  async function poll() {
    for (;;)
      try {
        const updates = await api('getUpdates', {
          offset,
          timeout: 30,
          allowed_updates: [
            'message',
            'callback_query',
            'chat_member',
            'my_chat_member',
          ],
        })
        if (!connected) console.info('You Found Telegram polling confirmed')
        connected = true
        for (const update of updates) {
          await handleUpdate(update, tx).catch(() =>
            console.warn('Could not handle Telegram update'),
          )
          offset = update.update_id + 1
        }
      } catch (error) {
        connected = false
        console.warn(
          'You Found polling error (' + (error.code || 'network') + ')',
        )
        // Give the other instance time to finish its long poll during rollout.
        await wait(Math.max(error.code === 409 ? randomInt(35, 46) : 5, Number(error.delay) || 0) * 1000)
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
function unfinishedStep(s, u) {
  if (u.status === 'new' && validDraft(u)) return 'media'
  if (u.sex !== 'm' || u.base || u.referralPaymentAt) return
  if (u.firstEntry ? entryStep(u) !== 'payment' || u.status !== 'new' : u.status !== 'approved') return
  if (s.orders.some(o => o.uid === u.uid && o.plan === 'base' && o.status === 'paid')) return
  return 'payment'
}

// Include registrations already in progress, without sending a backlog on rollout.
export function initializeEntryReminders(s, now = Date.now()) {
  if (s.entryRemindersEnabled) return
  for (const u of s.users) {
    if (!u.firstEntry || u.entryReminderAt || !unfinishedStep(s, u)) continue
    const due = u.firstEntry + entryDelay(u.sex)
    if (due > now) u.entryReminderAt = due
  }
  s.entryRemindersEnabled = true
}

function queueEntryReminder(s, u, now) {
  if (!u.entryReminderAt || u.entryReminderAt > now) return
  delete u.entryReminderAt
  const step = unfinishedStep(s, u)
  if (!step) return
  const text = step === 'media'
    ? 'Твоя регистрация почти завершена!\n\nОстался последний шаг — пройди верификацию.'
    : 'Твоя регистрация почти завершена!\n\nЧтобы продолжить, оплати подписку у менеджера.'
  notify(s, u, text, entryReminder, entryReminder + ':' + u.id + ':' + step, {
    step, subject: u.id, startedAt: u.firstEntry, at: now,
  })
}

export function reminders(s, now = Date.now()) {
  for (const u of s.users) {
    queueEntryReminder(s, u, now)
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
