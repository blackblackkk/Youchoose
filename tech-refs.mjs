import { createHash } from 'node:crypto'

// Staff acquisition is separate from the public invite-for-Premium programme.
// Links are random opaque IDs. A staff Telegram ID is only needed to prevent
// self-attribution; don't keep a second roster on the dating platform.
const validCode = (code) => typeof code === 'string' && /^[a-f0-9]{24}$/.test(code)
const validUID = (uid) => typeof uid === 'string' && /^[1-9]\d{0,15}$/.test(uid)
const ownerKey = (code, uid) => createHash('sha256').update(code + ':' + uid).digest('hex')

export async function setupTech(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS yf_tech_links (
    code text PRIMARY KEY, owner_key text NOT NULL, active boolean NOT NULL
  )`)
  await db.query(`CREATE TABLE IF NOT EXISTS yf_tech_clicks (
    code text NOT NULL REFERENCES yf_tech_links(code), day_start bigint NOT NULL,
    hits bigint NOT NULL, PRIMARY KEY(code,day_start)
  )`)
  await db.query(`CREATE TABLE IF NOT EXISTS yf_tech_starts (
    uid text PRIMARY KEY, code text NOT NULL REFERENCES yf_tech_links(code),
    stamp bigint NOT NULL
  )`)
  await db.query('CREATE INDEX IF NOT EXISTS yf_tech_cohorts ON yf_tech_starts(code,stamp)')
  await db.query('ALTER TABLE yf_tech_links ENABLE ROW LEVEL SECURITY')
  await db.query('ALTER TABLE yf_tech_clicks ENABLE ROW LEVEL SECURITY')
  await db.query('ALTER TABLE yf_tech_starts ENABLE ROW LEVEL SECURITY')
}

export async function saveLinks(db, links) {
  if (
    !Array.isArray(links) ||
    !links.every((l) => validCode(l?.code) && validUID(l.uid) && typeof l.active === 'boolean') ||
    new Set(links.map((l) => l.code)).size !== links.length
  ) throw Error('Проверьте реферальные ссылки.')
  if (!links.length) return
  const safe = links.map(({ code, uid, active }) => ({ code, owner_key: ownerKey(code, uid), active }))
  // A reissued employee account may not take over a former employee's history.
  const { rows } = await db.query(
    `INSERT INTO yf_tech_links (code,owner_key,active)
     SELECT code,owner_key,active FROM jsonb_to_recordset($1::jsonb)
       AS link(code text,owner_key text,active boolean)
     ON CONFLICT(code) DO UPDATE SET active=EXCLUDED.active
     WHERE yf_tech_links.owner_key=EXCLUDED.owner_key RETURNING code`,
    [JSON.stringify(safe)],
  )
  if (rows.length !== links.length) throw Error('Эта ссылка уже закреплена за другим сотрудником.')
}

// Reports use Moscow calendar days. Never retain IPs or client identifiers for clicks.
export async function techClick(tx, code) {
  if (!validCode(code)) return false
  const offset = 3 * 3600000
  const day = Math.floor((Date.now() + offset) / 86400000) * 86400000 - offset
  const { rows } = await tx.query(
    `INSERT INTO yf_tech_clicks(code,day_start,hits)
     SELECT code,$2,1 FROM yf_tech_links WHERE code=$1 AND active
     ON CONFLICT(code,day_start) DO UPDATE SET hits=yf_tech_clicks.hits+1
     RETURNING code`,
    [code, day],
  )
  return rows.length === 1
}

// Must run before recordBotEvent, while holding the platform transaction lock.
// Prior /start events include visitors who have not yet joined the channel.
export async function attachTech(s, db, uid, text) {
  const code = typeof text === 'string' && /^\/start(?:@\w+)? yf_([a-f0-9]{24})$/.exec(text)?.[1]
  if (!code || !validUID(uid) || s.users.some((u) => u.uid === uid)) return false
  const { rows } = await db.query(
    `INSERT INTO yf_tech_starts(uid,code,stamp)
     SELECT $1,code,$3 FROM yf_tech_links
     WHERE code=$2 AND active AND owner_key<>$4
       AND NOT EXISTS(SELECT 1 FROM yf_events WHERE uid=$1 AND action='start')
     ON CONFLICT(uid) DO NOTHING RETURNING code`,
    [uid, code, Date.now(), ownerKey(code, uid)],
  )
  return rows.length === 1
}

export async function forgetTech(db, uid) {
  await db.query('DELETE FROM yf_tech_starts WHERE uid=$1', [uid])
}

// The first /start defines the cohort. Outcomes may happen later and in any
// order (e.g. a payment can precede completing a profile). Count people once.
export async function techStats(s, db, codes, from, to) {
  if (
    !Array.isArray(codes) || !codes.every(validCode) ||
    !Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from >= to
  ) throw Error('Проверьте ссылки и период.')
  if (!codes.length) return []
  const result = new Map(codes.map((code) => [code, {
    code, clicks: 0, starts: 0, registrations: 0, verified: 0, payers: 0,
  }]))
  const bounds = [codes, from, to]
  const clicks = await db.query(
    `SELECT code,sum(hits) AS hits FROM yf_tech_clicks
     WHERE code=ANY($1::text[]) AND day_start >= $2 AND day_start < $3 GROUP BY code`,
    bounds,
  )
  for (const row of clicks.rows) result.get(row.code).clicks = Number(row.hits)
  const starts = await db.query(
    `SELECT uid,code,stamp FROM yf_tech_starts
     WHERE code=ANY($1::text[]) AND stamp >= $2 AND stamp < $3`,
    bounds,
  )
  const users = new Map(s.users.map((u) => [u.uid, u]))
  const paid = new Map()
  for (const o of s.orders) {
    if (o.plan === 'base' && o.status === 'paid' && o.amount > 0 && o.paid)
      paid.set(o.uid, Math.max(o.paid, paid.get(o.uid) || 0))
  }
  for (const { code, uid, stamp } of starts.rows) {
    const row = result.get(code)
    const p = users.get(uid)
    // An existing web profile can later be linked to a new Telegram shell.
    // It did not originate from this campaign.
    if (p && (p.created < Number(stamp) || p.role !== 'user' || p.banned || p.illustratedDemo)) continue
    row.starts++
    if (!p) continue
    if (!p.firstEntry && p.revision && p.name && ['m', 'w'].includes(p.sex)) row.registrations++
    if (p.sex === 'w' && (p.referralVerifiedAt || (p.photo && p.revision && p.status === 'approved')))
      row.verified++
    if (['m', 'w'].includes(p.sex) && (p.referralPaymentAt || paid.get(uid) >= p.created)) row.payers++
  }
  return [...result.values()]
}
