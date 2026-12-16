import { botName, channel } from './dist/core.js'

export async function activateReplacement(env = process.env, request = fetch) {
  const token = (env.YOUFOUND_NEXT_BOT_TOKEN ?? env.BOT_TOKEN ?? '').trim()
  if (!/^\d+:[A-Za-z0-9_-]+$/.test(token))
    throw new Error('missing or invalid bot token format')
  async function check(method, input = {}) {
    let result
    try {
      const res = await request('https://api.telegram.org/bot' + token + '/' + method, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(6500),
      })
      result = await res.json()
    } catch {
      throw new Error(method + ' unavailable')
    }
    if (!result?.ok || !result.result) throw new Error(method + ' rejected')
    return result.result
  }

  const me = await check('getMe')
  if (!me.is_bot || !Number.isSafeInteger(me.id) ||
      me.username?.toLowerCase() !== botName.toLowerCase())
    throw new Error('connected token does not match @' + botName)
  const member = await check('getChatMember', { chat_id: channel, user_id: me.id })
  if (!['administrator', 'creator'].includes(member.status))
    throw new Error('bot is not an administrator of ' + channel)
  const webhook = await check('getWebhookInfo')
  if (webhook.url !== '') throw new Error('existing webhook prevents polling')
  env.BOT_TOKEN = token
}
