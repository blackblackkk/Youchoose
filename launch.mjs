import { activateReplacement } from './telegram-cutover.mjs'

try {
  await activateReplacement()
  console.info('You Found cutover: bot identity and channel verified; polling available')
} catch (error) {
  console.error('You Found cutover blocked: ' + error.message)
  process.exit(1)
}
// Load after token validation so all consumers use the same credentials.
await import('./server.mjs')
