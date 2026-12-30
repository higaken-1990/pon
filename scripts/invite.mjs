#!/usr/bin/env node
// 端末を1台招待するリンクを作る。使い方: PON_DB_ID=<DB の番号> PON_DOMAIN=<ドメイン> npm run invite -- <端末の名前>
// 名前は、Discord に届く紙の「○○の 12月30日の 宿題の紙です。」に出る。だれの端末か分かる呼び名にする
// 同じ名前で作り直すと、前の端末の招待は消える。やめさせるだけなら npm run invite -- --stop <端末の名前>
import { execFileSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'

const { PON_DB_ID, PON_DOMAIN } = process.env
const stop = process.argv.includes('--stop')
const name = process.argv.slice(2).find((word) => word !== '--stop') ?? ''
if (!PON_DB_ID || !PON_DOMAIN || !/^[\p{L}\p{N}ー_-]{1,20}$/u.test(name)) {
  console.error(
    '使い方: PON_DB_ID=<DB の番号> PON_DOMAIN=<ドメイン> npm run invite -- [--stop] <端末の名前（字と数だけ）>',
  )
  process.exit(1)
}
const code = randomBytes(32).toString('base64url')
const invite = createHash('sha256').update(code).digest('hex')
const sql = stop
  ? `DELETE FROM member WHERE name = '${name}' RETURNING name`
  : `REPLACE INTO member VALUES ('${name}', '${invite}', NULL, date('now'))`
const output = execFileSync('npx', ['cf', 'd1', 'query', PON_DB_ID, '--sql', sql], {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
  env: { ...process.env, CF_SEND_TELEMETRY: 'false' },
})
if (stop && [JSON.parse(output)].flat().every(({ results }) => results.length === 0)) {
  console.error(`「${name}」という端末は、招待していません。何も変えていません。`)
  process.exit(1)
}
console.log(
  stop
    ? `「${name}」の招待を取り消しました。`
    : `「${name}」で、7日のうちに1度だけ開いてください。\nhttps://${PON_DOMAIN}/#join=${code}`,
)
