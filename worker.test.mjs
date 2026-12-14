import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'
import { botName, person } from './dist/core.js'
import { storage } from './store.mjs'
import { checkBot } from './bot.mjs'

const db = new PGlite()
const tx = await storage(db)
await tx((s) => {
  person(s, '42').role = 'owner'
})
const before = await db.query('SELECT data FROM platform')
Object.assign(process.env, {
  BOT_TOKEN: '42:synthetic',
  ADMIN_IDS: '42',
  ORIGIN: 'https://example.org',
  DATABASE_URL: 'postgresql://test:test@localhost/example',
})
const answers = {
  getMe: { username: botName, id: 42 },
  getWebhookInfo: { url: '' },
  getChatMember: { status: 'administrator' },
}
const calls = []
globalThis.fetch = async (url) => {
  const method = new URL(url).pathname.split('/').pop()
  calls.push(method)
  assert.ok(Object.hasOwn(answers, method))
  return Response.json({ ok: true, result: answers[method] })
}
for (const [field, key, bad] of [
  ['getMe', 'username', 'other_bot'],
  ['getWebhookInfo', 'url', 'https://example.org/webhook'],
  ['getChatMember', 'status', 'member'],
]) {
  const original = answers[field][key]
  answers[field][key] = bad
  await assert.rejects(checkBot())
  answers[field][key] = original
}
let ended = false
pg.Client = class {
  on() {}
  async connect() {}
  async end() {
    ended = true
  }
  query(sql) {
    assert.match(sql.trim(), /^SELECT /)
    return db.query(sql)
  }
}
process.argv[2] = 'check'
calls.length = 0
await import('./worker.mjs')
assert.ok(ended)
assert.deepEqual(calls, ['getMe', 'getWebhookInfo', 'getChatMember'])
assert.deepEqual(await db.query('SELECT data FROM platform'), before)
const exit = process.exit
const error = console.error
try {
  process.env.ADMIN_IDS = '43'
  process.exit = (code) => {
    throw Error('rejected ' + code)
  }
  console.error = () => {}
  await assert.rejects(import('./worker.mjs?wrong-owner'), /rejected 1/)
} finally {
  process.exit = exit
  console.error = error
  await db.close()
}
console.log(
  'Standalone worker: read-only staging, webhook, bot, channel and owner guards passed',
)
