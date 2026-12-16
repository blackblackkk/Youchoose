import test from 'node:test'
import assert from 'node:assert/strict'
import { activateReplacement } from './telegram-cutover.mjs'

function check({ username = 'YouFoundAppBot', member = 'administrator', webhook = '', networkError = false } = {}) {
  const env = { BOT_TOKEN: '321:preserved', YOUFOUND_NEXT_BOT_TOKEN: ' 123:replacement\n' }
  const methods = []
  const request = async (target, options) => {
    const method = new URL(target).pathname.split('/').at(-1)
    assert.equal(new URL(target).pathname, '/bot123:replacement/' + method)
    methods.push(method)
    if (networkError) throw Error(target)
    if (method === 'getChatMember') {
      assert.deepEqual(JSON.parse(options.body), { chat_id: '@youfounddating', user_id: 123 })
    }
    return Response.json({ ok: true, result: {
      getMe: { id: 123, username, is_bot: true },
      getChatMember: { status: member },
      getWebhookInfo: { url: webhook },
    }[method] })
  }
  return { env, methods, run: () => activateReplacement(env, request) }
}
test('activates the correct new bot after checking channel and polling', async () => {
  const { env, methods, run } = check()
  await run()
  assert.equal(env.BOT_TOKEN, '123:replacement')
  assert.deepEqual(methods, ['getMe', 'getChatMember', 'getWebhookInfo'])
})
for (const [options, match, count] of [
  [{ username: 'YouChooseAp_bot' }, /does not match/, 1],
  [{ member: 'member' }, /not an administrator/, 2],
  [{ webhook: 'https://other.example/hook' }, /existing webhook/, 3],
  [{ networkError: true }, /^Error: getMe unavailable$/, 1],
]) {
  test('refuses activation without altering credentials: ' + match, async () => {
    const { env, methods, run } = check(options)
    await assert.rejects(run, match)
    assert.equal(env.BOT_TOKEN, '321:preserved')
    assert.equal(methods.length, count)
  })
}
