#!/usr/bin/env node
// 遊びのログを、起きた順の文で出す。使い方: PON_DB_ID=<DB の番号> npm run log -- [何日前から。無ければ 7]
// npm run log:unclear なら、「わかりにくい」と伝えられた問題だけを、中身の全部と一緒に出す
import { execFileSync } from 'node:child_process'
import { runnerImport } from 'vite'

const { PON_DB_ID } = process.env
const unclear = process.argv.includes('--unclear')
const days = Number(process.argv.slice(2).find((word) => word !== '--unclear') ?? 7)
if (!PON_DB_ID || !Number.isInteger(days) || days < 0) {
  console.error('使い方: PON_DB_ID=<DB の番号> npm run log -- [何日前から]')
  process.exit(1)
}
const sql = `SELECT device, n, at, what, detail FROM log WHERE received >= date('now', '-${days} days') ORDER BY device, n`
const output = execFileSync('npx', ['cf', 'd1', 'query', PON_DB_ID, '--sql', sql], {
  encoding: 'utf8',
  maxBuffer: 2 ** 28,
  env: { ...process.env, CF_SEND_TELEMETRY: 'false' },
})
const { module } = await runnerImport('./src/record/read.ts')
const answers = [JSON.parse(output)].flat()
const rows = answers.flatMap(({ results }) => results)
const lines = unclear ? module.readUnclear(rows) : module.readLog(rows)
console.log(lines.join('\n') || (unclear ? '「わかりにくい」は、まだ無い' : 'ログはまだ無い'))
