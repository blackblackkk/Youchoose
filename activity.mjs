import { isIP } from 'node:net'
import { Reader } from 'mmdb-lib'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { staffAccess, check } from './dist/core.js'

export async function setupActivity(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS yf_events (
    seq bigserial PRIMARY KEY, uid text NOT NULL, stamp bigint NOT NULL,
    channel text NOT NULL, action text NOT NULL, ip inet,
    handle text, given_name text, detail text, dedup text UNIQUE
  )`)
  await db.query('ALTER TABLE yf_events ENABLE ROW LEVEL SECURITY')
  await db.query(
    'CREATE INDEX IF NOT EXISTS yf_events_person ON yf_events(uid,seq DESC)',
  )
  await db.query(
    'CREATE INDEX IF NOT EXISTS yf_events_action ON yf_events(action,seq DESC)',
  )
  await db.query(
    'CREATE INDEX IF NOT EXISTS yf_events_ip ON yf_events(stamp) WHERE ip IS NOT NULL',
  )
}

export function clientIP(req, render = process.env.RENDER === 'true') {
  const raw = render
    ? req.headers['cf-connecting-ip']
    : req.socket?.remoteAddress
  if (typeof raw !== 'string') return null
  const ip = raw.replace(/^::ffff:(?=\d+\.)/i, '')
  return isIP(ip) && !ip.includes('%') ? ip : null
}
const countries = new Intl.DisplayNames(['ru'], { type: 'region' })
const readers = new Map()
let cities
function locationFor(ip) {
  const version = isIP(ip)
  if (!version) return
  if (!readers.has(version)) {
    const file = new URL(
      import.meta.resolve(
        '@ip-location-db/dbip-city-mmdb/dbip-city-ipv' + version + '.mmdb',
      ),
    )
    readers.set(version, new Reader(readFileSync(file)))
  }
  return readers.get(version).get(ip)
}
function localCity(country, name) {
  if (!name) return 'город неизвестен'
  if (!cities) {
    cities = new Map()
    const file = readFileSync(new URL('./dist/cities.txt.gz', import.meta.url))
    for (const row of gunzipSync(file).toString().split('\n')) {
      const [code, en, ru] = row.split('\t')
      if (ru) cities.set(code + ':' + en, ru.trim())
    }
  }
  return cities.get(country + ':' + name.replace(/^St /, 'Saint ')) || name
}
export function ipLabel(ip) {
  if (!ip) return ''
  try {
    const data = locationFor(ip)
    const code = data?.country_code
    const country = /^[A-Z]{2}$/.test(code)
      ? countries.of(code)
      : 'страна неизвестна'
    return ip + ' (' + country + ', ' + localCity(code, data?.city) + ')'
  } catch {
    return ip + ' (геолокация недоступна)'
  }
}

export async function recordEvent(db, uid, channel, action, meta = {}) {
  if (!action) return
  await db.query(
    `INSERT INTO yf_events(uid,stamp,channel,action,handle,given_name,detail,dedup,ip)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(dedup) DO NOTHING`,
    [
      String(uid),
      meta.at || Date.now(),
      channel,
      action,
      meta.handle || null,
      meta.name || null,
      meta.detail || null,
      meta.key || null,
      meta.ip || null,
    ],
  )
}

// Only Telegram command categories. Never store message bodies or deep-link tokens.
const commands = new Map([
  ['/start', 'start'],
  ['/on', 'alertsOn'],
  ['/off', 'alertsOff'],
  ['/news', 'news'],
  ['/status', 'status'],
  ['/website', 'website'],
  ['/id', 'myId'],
])
export async function recordBotEvent(tx, from, m, cmd, callback) {
  const action = callback ? 'channelCheck' : commands.get(cmd)
  if (!action || !m.message_id || !tx.query) return
  const payload = m.text?.split(/\s+/)[1] || ''
  const detail =
    action !== 'start'
      ? null
      : payload.startsWith('ref_')
        ? 'ref'
        : ['create', 'website', 'verify'].includes(payload)
          ? payload
          : payload
            ? 'link'
            : null
  const key = callback
    ? 'cb:' + callback.id
    : 'tg:' + from.id + ':' + m.message_id
  await recordEvent(tx, from.id, 'bot', action, {
    key,
    detail,
    name: from.first_name?.slice(0, 80),
    handle: from.username?.slice(0, 32),
    at: Number.isSafeInteger(m.date) && !callback ? m.date * 1000 : Date.now(),
  })
}

const operations = new Set([
  'changeEntry',
  'requestManager',
  'paymentOpened',
  'register',
  'post',
  'view',
  'reply',
  'send',
  'reportChat',
  'report',
  'blockChat',
  'block',
  'unblock',
  'bookmark',
  'rate',
  'react',
  'saveAvatar',
  'notificationPreference',
  'archive',
  'hide',
  'bump',
  'uploadPhoto',
  'removePhoto',
  'invoice',
  'redeemTrial',
  'saveMatchmaker',
])
const screens = new Set([
  'feed',
  'chats',
  'me',
  'mine',
  'membership',
  'services',
  'post',
  'saved',
  'subscribe',
])
export function appAction(x) {
  if (x.op === 'read') {
    if (x.screen === 'open') return 'open'
    return screens.has(x.screen) ? 'nav_' + x.screen : null
  }
  if (x.op === 'beginEntry') return x.sex === 'm' ? 'maleEntry' : 'femaleEntry'
  if (x.op === 'post' && x.id) return 'editAd'
  if (x.op === 'view' && x.person === true) return 'viewProfile'
  return operations.has(x.op) ? x.op : null
}

export const expireIPs = (db) =>
  db.query('UPDATE yf_events SET ip=NULL WHERE ip IS NOT NULL AND stamp < $1', [
    Date.now() - 30 * 86400000,
  ])

export async function activityPage(db, s, actor, x) {
  check(staffAccess(actor), 'Нет доступа')
  const {
    mode = 'starts',
    days = 0,
    q = '',
    uid = '',
    before = '',
    source = '',
  } = x
  check(
    ['starts', 'all', 'logins'].includes(mode) &&
      [0, 1, 7, 30].includes(days) &&
      typeof q === 'string' &&
      q.length <= 90 &&
      typeof uid === 'string' &&
      uid.length <= 80 &&
      typeof before === 'string' &&
      /^\d{0,18}$/.test(before) &&
      ['', 'bot', 'web', 'mini'].includes(source),
  )
  const users = new Map(s.users.map((p) => [p.uid, p]))
  const params = [],
    where = []
  const arg = (v) => '$' + params.push(v)
  const term = q.trim().replace(/^@/, '').toLowerCase()
  if (mode === 'starts') where.push("action='start'")
  if (mode === 'logins')
    where.push("action IN ('open','signin','signup','link')")
  if (source) where.push('channel=' + arg(source))
  if (days) where.push('stamp >= ' + arg(Date.now() - days * 86400000))
  if (uid) where.push('uid=' + arg(uid))
  if (term) {
    const ids = s.users
      .filter((p) =>
        [p.name, p.username, p.id].some((t) => t?.toLowerCase().includes(term)),
      )
      .map((p) => p.uid)
    const str = arg(term)
    where.push(`(uid=ANY(${arg(ids)}::text[]) OR strpos(lower(uid),${str})>0
      OR strpos(lower(handle),${str})>0 OR strpos(lower(given_name),${str})>0
      OR strpos(host(ip),${str})>0)`)
  }
  const filter = () => (where.length ? ' WHERE ' + where.join(' AND ') : '')
  const totals = (
    await db.query(
      'SELECT count(*) AS total,count(distinct uid) AS people FROM yf_events' +
        filter(),
      params,
    )
  ).rows[0]
  if (before) where.push('seq < ' + arg(before))
  const { rows } = await db.query(
    `
    SELECT e.*,host(e.ip) AS address,
      (SELECT h.handle FROM yf_events h WHERE h.uid=e.uid AND h.channel='bot' ORDER BY h.seq DESC LIMIT 1) AS recent_handle,
      (SELECT h.given_name FROM yf_events h WHERE h.uid=e.uid AND h.channel='bot' ORDER BY h.seq DESC LIMIT 1) AS recent_name,
      CASE WHEN e.action='start' THEN EXISTS(
        SELECT 1 FROM yf_events h WHERE h.uid=e.uid AND h.action='start' AND h.seq<e.seq
      ) END AS repeat
    FROM (SELECT * FROM yf_events ${filter()} ORDER BY seq DESC LIMIT 31) e ORDER BY e.seq DESC`,
    params,
  )
  return {
    total: Number(totals.total),
    people: Number(totals.people),
    next: rows.length > 30 ? String(rows[29].seq) : '',
    items: rows.slice(0, 30).map((r) => {
      const p = users.get(r.uid)
      return {
        uid: r.uid,
        id: p?.id,
        name: p?.name || r.given_name || r.recent_name || '',
        username: p?.username || r.handle || r.recent_handle || '',
        action: r.action,
        source: r.channel,
        at: Number(r.stamp),
        detail: r.detail,
        repeat: r.repeat,
        address: ipLabel(r.address),
      }
    }),
  }
}
