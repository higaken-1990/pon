// 「やめて、記録を消す」の後に着いた送信が、残らないこと。本物の worker/index.ts と migrations/ の SQL を、
// 手元の SQLite で動かす（D1 の中身は SQLite。batch は1つのまとまりで行う）
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { beforeEach, expect, test } from 'vitest'
import { lines } from '../src/record/samples'

// 型は worker/tsconfig.json で調べる。ここから型を追うと、画面の側の型と混ざる
const path = '../worker/index.ts'
const { default: worker } = await import(/* @vite-ignore */ path)

let db: DatabaseSync
beforeEach(() => {
  db = new DatabaseSync(':memory:')
  const migrations = join(import.meta.dirname, '../migrations')
  for (const file of readdirSync(migrations).sort()) db.exec(readFileSync(join(migrations, file), 'utf8'))
})

const prepare = (sql: string) => {
  const bind = (...values: string[]) => ({ run: async () => db.prepare(sql).run(...values) })
  return { bind }
}
async function batch(statements: { run: () => Promise<unknown> }[]) {
  db.exec('BEGIN')
  for (const statement of statements) await statement.run()
  db.exec('COMMIT')
}
const env = { DB: { prepare, batch }, LIMIT: { limit: async () => ({ success: true }) } }

async function call(method: 'POST' | 'DELETE', body: unknown): Promise<number> {
  const request = new Request('http://pon/api/log', {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  return (await worker.fetch(request, env)).status
}
const post = (device: string) => call('POST', { device, lines })
const forget = (device: string) => call('DELETE', { device })
const count = (table: 'log' | 'forgotten', device: string) =>
  db.prepare(`SELECT count(*) AS count FROM ${table} WHERE device = ?`).get(device)?.['count']

const mine = '11111111-1111-4111-8111-111111111111'
const other = '22222222-2222-4222-8222-222222222222'
/** やめた後に、また「送る」を選んだ端末の、新しい番号 */
const restarted = '44444444-4444-4444-8444-444444444444'

test.each([
  ['消す前に送った物がある', true],
  ['消す時には1行も無い', false],
])('消した後に着いた送信は、残さない: %s', async (_, sentBefore) => {
  await post(other)
  if (sentBefore) await post(mine)
  expect(await forget(mine)).toBe(204)
  // 204 なら、端末は送れたことにして、同じ物を送り続けない
  expect(await post(mine)).toBe(204)
  expect(count('log', mine)).toBe(0)
  expect(count('log', other)).toBe(lines.length)
  // だれかが消した後でも、消していない番号の送信は入る
  await post(restarted)
  expect(count('log', restarted)).toBe(lines.length)
})

test('返事が届かず、もう一度消しに来ても通る', async () => {
  expect(await forget(mine)).toBe(204)
  expect(await forget(mine)).toBe(204)
  await post(mine)
  expect(count('log', mine)).toBe(0)
})

test('消した端末の番号は、180日を超えたら残さない', async () => {
  await forget(mine)
  await forget(other)
  db.prepare("UPDATE forgotten SET received = date('now', '-181 days') WHERE device = ?").run(mine)
  db.prepare("UPDATE forgotten SET received = date('now', '-180 days') WHERE device = ?").run(other)
  await post('33333333-3333-4333-8333-333333333333')
  expect(count('forgotten', mine)).toBe(0)
  expect(count('forgotten', other)).toBe(1)
})
