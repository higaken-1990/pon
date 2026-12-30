#!/usr/bin/env node
// 宿題の紙を送る Discord の URL（ウェブフック）を登録する。使い方: PON_DB_ID=<DB の番号> npm run discord
import { execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline/promises'

const { PON_DB_ID } = process.env
if (!PON_DB_ID) {
  console.error('使い方: PON_DB_ID=<DB の番号> npm run discord')
  process.exit(1)
}
const ask = createInterface({ input: process.stdin, output: process.stdout })
const url = (await ask.question('Discord のウェブフックの URL を貼って Enter: ')).trim()
ask.close()
if (!/^https:\/\/(?:\w+\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(url)) {
  console.error('ウェブフックの URL ではありません。登録していません。')
  process.exit(1)
}
try {
  execFileSync(
    'npx',
    [
      'cf',
      'd1',
      'query',
      PON_DB_ID,
      '--sql',
      `INSERT INTO discord (id, url) VALUES (1, '${url}') ON CONFLICT (id) DO UPDATE SET url = excluded.url`,
    ],
    {
      stdio: ['ignore', 'ignore', 'inherit'],
      env: { ...process.env, CF_SEND_TELEMETRY: 'false' },
    },
  )
} catch {
  // エラーの文には、URL の入ったコマンドがそのまま出る
  console.error('DB に登録できませんでした。DB の番号と、Cloudflare にログインしているかを確かめてください。')
  process.exit(1)
}
const { ok } = await fetch(url, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ content: 'ポンの 宿題の紙が、ここに届きます。' }),
})
console.log(
  ok
    ? '登録しました。Discord に、ためしの1通を送りました。'
    : '登録しましたが、Discord に断られました。URL を確かめてください。',
)
