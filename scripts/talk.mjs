#!/usr/bin/env node
// Discord のボットに「/ポン」を足す。使い方: PON_DB_ID=<DB の番号> PON_DOMAIN=<ドメイン> npm run talk -- [--stop] <トークンを書いたファイル>
// 答えるチャンネルは、宿題の紙が届く所（npm run discord で登録した所）。トークンは読むだけで、どこにも書かない
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const { PON_DB_ID, PON_DOMAIN } = process.env
const stop = process.argv.includes('--stop')
const file = process.argv.slice(2).find((word) => word !== '--stop')
if (!PON_DB_ID || !PON_DOMAIN || !file) {
  console.error(
    '使い方: PON_DB_ID=<DB の番号> PON_DOMAIN=<ドメイン> npm run talk -- [--stop] <トークンを書いたファイル>',
  )
  process.exit(1)
}
function quit(text) {
  console.error(text)
  process.exit(1)
}
function query(sql) {
  try {
    const output = execFileSync('npx', ['cf', 'd1', 'query', PON_DB_ID, '--sql', sql], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      env: { ...process.env, CF_SEND_TELEMETRY: 'false' },
    })
    return [JSON.parse(output)].flat().flatMap(({ results }) => results)
  } catch {
    return quit('DB につなげませんでした。DB の番号と、Cloudflare にログインしているかを確かめてください。')
  }
}
const authorization = `Bot ${readFileSync(file, 'utf8').trim()}`
async function discord(method, url, body, headers = { authorization }) {
  const response = await fetch(url, {
    method,
    headers: {
      ...headers,
      'content-type': 'application/json',
      'user-agent': 'DiscordBot (https://higaken-1990.github.io/pon/, 1.0)',
    },
    ...(body && { body: JSON.stringify(body) }),
  }).catch(() => quit('Discord につながりませんでした。'))
  if (response.ok) return response.json()
  // URL には合言葉が入ることがあるので、出さない
  const { code, message } = await response.json().catch(() => ({}))
  return quit(`Discord に断られました（${response.status} ${code ?? ''} ${message ?? ''}）。`)
}

const API = 'https://discord.com/api/v10/applications'
const [place] = query('SELECT url FROM discord')
if (!place) quit('先に npm run discord で、宿題の紙の送り先を登録してください。')
const { channel_id: channel, guild_id: guild } = await discord('GET', place.url, undefined, {})
const { id, verify_key: key } = await discord('GET', `${API}/@me`)
if (![channel, guild, id].every((one) => /^\d+$/.test(one)) || !/^[\da-f]{64}$/.test(key))
  quit('Discord の返事の形が、思っていた物とちがいます。何も変えていません。')
const commands = `${API}/${id}/guilds/${guild}/commands`

if (stop) {
  await discord('PUT', commands, [])
  await discord('PATCH', `${API}/@me`, { interactions_endpoint_url: null })
  query('DELETE FROM kyaro')
  console.log('「/ポン」をやめました。')
} else {
  // Discord は、受け口が正しく答えるかを確かめてから登録する。だから、先に鍵を置く
  query(`REPLACE INTO kyaro VALUES (1, '${key}', '${channel}')`)
  await discord('PATCH', `${API}/@me`, { interactions_endpoint_url: `https://${PON_DOMAIN}/api/kyaro` })
  await discord('PUT', commands, [
    {
      name: 'ポン',
      description: 'ポンと はなす',
      options: [
        {
          type: 3,
          name: 'はなすこと',
          description: 'れい: きのう 何問 おしえたっけ？',
          required: true,
          max_length: 200,
        },
      ],
    },
  ])
  console.log('「/ポン」を足しました。宿題の紙が届くチャンネルで、「/ポン」と打ってみてください。')
}
