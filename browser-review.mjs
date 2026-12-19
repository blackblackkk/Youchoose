import { recordEvent } from './activity.mjs'
import { randomUUID, randomInt } from 'node:crypto'
import { normalizeMedia, savePhoto } from './media.mjs'
import { check, run } from './dist/core.js'
const tasks = [
  'Поверните голову вправо и моргните',
  'Поднимите два пальца рядом с лицом',
  'Коснитесь подбородка и улыбнитесь',
  'Поверните голову влево и улыбнитесь',
]
let processing = false
export async function browserReview(tx, uid, x) {
  function applicant(s) {
    const u = s.users.find((p) => p.uid === uid)
    check(
      u &&
        !u.banned &&
        u.draft?.sex === 'w' &&
        u.draft.ticket &&
        u.status !== 'pending' &&
        (!u.firstEntry || u.privacyAt),
      'Подтвердите согласие на проверку',
    )
    return u
  }
  if (x.op === 'webChallenge')
    return tx(async (s, db) => {
      const u = applicant(s)
      await recordEvent(db, uid, 'web', 'challenge')
      const challenge = {
        token: randomUUID(),
        at: Date.now(),
        task: tasks[randomInt(tasks.length)],
        ticket: u.draft.ticket,
      }
      u.challenge = challenge
      return {
        token: challenge.token,
        task: challenge.task,
        index: tasks.indexOf(challenge.task),
      }
    })
  function pending(s) {
    const u = applicant(s),
      c = u.challenge
    check(
      c?.ticket === u.draft.ticket &&
        c.token === x.token &&
        Date.now() - c.at >= 4000 &&
        Date.now() - c.at < 600000,
      'Запишите видео заново по новому заданию',
    )
    return u
  }
  check(
    x.consent === true &&
      typeof x.image === 'string' &&
      typeof x.video === 'string' &&
      x.image.length < 2600000 &&
      /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(x.image) &&
      x.video.length < 9000000 &&
      /^[a-zA-Z0-9+/=]+$/.test(x.video),
    'Проверьте фото и видеозапись',
  )
  await tx((s) => {
    pending(s)
  })
  check(
    !processing,
    'Сейчас обрабатывается другая запись. Повторите отправку через несколько секунд.',
  )
  processing = true
  try {
    const img = await normalizeMedia(
      Buffer.from(x.image.split(',')[1], 'base64'),
    )
    const video = await normalizeMedia(
      Buffer.from(x.video, 'base64'),
      true,
      true,
    )
    await tx(async (s, db) => {
      const u = pending(s)
      await savePhoto(db, u, img)
      await db.query(
        'INSERT INTO recordings(id,video) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET video=excluded.video',
        [u.id, video],
      )
      run(s, u, { op: 'profile', consent: true, task: u.challenge.task })
      await recordEvent(db, uid, 'web', 'profile')
    })
    return { ok: true }
  } finally {
    processing = false
  }
}
