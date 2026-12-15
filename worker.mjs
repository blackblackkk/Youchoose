import { databaseClient } from './database.mjs'
import { transactions } from './store.mjs'
import { checkBot, startBot } from './bot.mjs'

const { BOT_TOKEN, ADMIN_IDS, ORIGIN, DATABASE_URL } = process.env
let stage = 'настройки окружения'
try {
  if (
    !BOT_TOKEN ||
    !/^\d+(,\d+)*$/.test(ADMIN_IDS || '') ||
    !/^postgres(?:ql)?:\/\//i.test(DATABASE_URL || '') ||
    new URL(ORIGIN).protocol !== 'https:' ||
    !['check', 'start'].includes(process.argv[2])
  )
    throw Error()
  stage = 'Telegram, имя бота, отсутствие webhook и права в канале'
  await checkBot()
  stage = 'соединение с PostgreSQL'
  const client = databaseClient(DATABASE_URL)
  client.on('error', () => {
    console.error('You Found: потеряно соединение с базой.')
    process.exit(1)
  })
  await client.connect()
  stage = 'база You Found и список владельцев ADMIN_IDS'
  const { rows } = await client.query(`
    SELECT u->>'uid' AS uid FROM platform, jsonb_array_elements(data->'users') u
    WHERE id=1 AND u->>'role'='owner' AND jsonb_typeof(data->'jobs')='array'
  `)
  const owners = new Set(rows.map((r) => r.uid))
  const ids = ADMIN_IDS.split(',')
  if (!ids.every((id) => owners.has(id))) throw Error()
  stage = 'права на таблицы You Found'
  const {
    rows: [grants],
  } = await client.query(`
    SELECT has_table_privilege('platform','UPDATE')
       AND has_table_privilege('portraits','INSERT')
       AND has_table_privilege('portraits','UPDATE')
       AND has_table_privilege('recordings','INSERT')
       AND has_table_privilege('recordings','UPDATE') AS allowed
  `)
  if (!grants.allowed) throw Error()
  await client.query(
    'SELECT p.image,r.video FROM portraits p,recordings r LIMIT 0',
  )
  if (process.argv[2] === 'check') {
    await client.end()
    console.info('You Found: проверка Telegram и PostgreSQL пройдена.')
  } else {
    stage = 'запуск бота'
    await startBot(transactions(client))
  }
} catch {
  // Avoid logging the database URL, tokens, or the Telegram request URL.
  console.error('You Found: ошибка проверки — ' + stage + '.')
  process.exit(1)
}
