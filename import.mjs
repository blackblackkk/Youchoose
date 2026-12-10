import { DatabaseSync } from 'node:sqlite'
import pg from 'pg'
import { storage } from './store.mjs'
import { person, day } from './dist/core.js'
const file = process.argv[2]
if (!file) throw Error('Provide read-only legacy database path')
const old = new DatabaseSync(file, { readOnly: true })
const rows = old
  .prepare(
    "SELECT uid,username,body,submitted,EXISTS(SELECT 1 FROM orders WHERE orders.uid=profiles.uid AND status='paid') paid FROM profiles",
  )
  .all()
const days = Number(process.env.LEGACY_DAYS || 0)
if (!Number.isInteger(days) || days < 0) throw Error('Invalid LEGACY_DAYS')
console.log({
  profiles: rows.length,
  previouslyPaid: rows.filter((r) => r.paid).length,
  days,
})
if (process.argv.includes('--apply')) {
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    const tx = await storage(db)
    await tx((s) => {
      if (s.imported) throw Error('Legacy import already completed')
      for (const row of rows) {
        const u = person(s, row.uid),
          p = JSON.parse(row.body)
        if (u.status !== 'new')
          throw Error('Existing profile conflict. No changes applied.')
        Object.assign(u, {
          username: row.username,
          name: p.name,
          age: p.age,
          sex: p.sex,
          city: p.city,
          bio: p.bio,
          created: row.submitted,
          status: 'rejected',
          reason:
            'Заполните страну и пройдите видеопроверку для новой версии YouChoose.',
        })
        if (row.paid && days) u.base = Date.now() + days * day
      }
      s.imported = Date.now()
    })
  } finally {
    await db.end()
  }
}
old.close()
