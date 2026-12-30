// 本番の版を調べて戻す手順と、ログを読む手順。本物の cf を、偽の Cloudflare につないで動かす
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import type { Row } from '../src/record/read'
import { batch, notes } from '../src/record/samples'
import { startWorker } from './worker'

const id = (letter: string) => `${letter.repeat(8)}-0000-4000-8000-000000000000`
let server: Server
let released: string[][]
let logged: Row[]
let asked: { method: string | undefined; url: string | undefined; body: string }[]

beforeEach(async () => {
  asked = []
  released = []
  logged = []
  server = createServer((request, response) => {
    let body = ''
    request.on('data', (chunk) => (body += String(chunk)))
    request.on('end', () => {
      asked.push({ method: request.method, url: request.url, body })
      const deployments = released.map((versions, index) => ({
        id: `d${index}`,
        strategy: 'percentage',
        versions: versions.map((version) => ({ version_id: id(version), percentage: 100 / versions.length })),
      }))
      const result = request.url?.includes('/d1/')
        ? [{ success: true, meta: {}, results: logged }]
        : request.method === 'POST'
          ? {}
          : { deployments }
      response.setHeader('content-type', 'application/json')
      response.end(JSON.stringify({ success: true, errors: [], messages: [], result }))
    })
  }).listen(0)
  await once(server, 'listening')
})
afterEach(() => void server.close())

const release = (...args: string[]) => run('scripts/release.sh', args)
async function run(command: string, args: readonly string[], more: Readonly<Record<string, string>> = {}) {
  const address = server.address()
  const port = typeof address === 'object' ? address?.port : 0
  const root = join(import.meta.dirname, '..')
  const child = spawn(join(root, command), args, {
    cwd: root,
    env: {
      ...process.env,
      CF_SEND_TELEMETRY: 'false',
      CLOUDFLARE_API_BASE_URL: `http://localhost:${port}/client/v4`,
      CLOUDFLARE_API_TOKEN: 'fake',
      CLOUDFLARE_ACCOUNT_ID: '0'.repeat(32),
      ...more,
    },
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  let output = ''
  child.stdout.on('data', (chunk) => (output += String(chunk)))
  const [code] = await once(child, 'close')
  return { ok: code === 0, output: output.trim() }
}

test.for([
  ['ふつうに出した後', [['b'], ['a']], 'b', 'a'],
  ['だめな版から戻した後は、だめな版を選ばない', [['b'], ['c'], ['b'], ['a']], 'b', 'a'],
  ['2つの版に分けて出していた時は数えない', [['c'], ['b', 'c'], ['a']], 'c', 'a'],
] as const)('%s', async ([, list, now, last]) => {
  released = list.map((versions) => [...versions])
  expect(await release('now')).toEqual({ ok: true, output: id(now) })
  expect(await release('last')).toEqual({ ok: true, output: id(last) })
})

test('前の版が無ければ、止まる', async () => {
  released = [['a']]
  expect((await release('last')).ok).toBe(false)
  released = []
  expect((await release('now')).ok).toBe(false)
})

test('選んだ版に、全部の人を戻す', async () => {
  expect((await release('back', id('a'))).ok).toBe(true)
  expect(asked).toHaveLength(1)
  expect(asked[0]).toMatchObject({
    method: 'POST',
    url: expect.stringMatching(/\/workers\/scripts\/pon\/deployments$/),
  })
  expect(JSON.parse(asked[0]?.body ?? '')).toEqual({
    strategy: 'percentage',
    versions: [{ version_id: id('a'), percentage: 100 }],
  })
})

test('戻す版が空や変な字なら、何も頼まずに止まる', async () => {
  for (const strange of ['', 'null', `${id('a')}","percentage":0},{"version_id":"${id('b')}`])
    expect((await release('back', strange)).ok).toBe(false)
  expect(asked).toEqual([])
})

test('新しい版が続けて返るまで待つ。前の版が混ざったら、数え直す', async () => {
  const bin = mkdtempSync(join(tmpdir(), 'pon-wait-'))
  // 9回新しく、1回前の版、その後はずっと新しい
  const curl = 'echo >> "$0.count"; [ "$(wc -l < "$0.count")" -eq 10 ] && echo old || echo new'
  for (const [name, body] of Object.entries({ curl, cmp: 'grep -q new' }))
    writeFileSync(join(bin, name), `#!/bin/bash\n${body}\n`, { mode: 0o755 })
  const more = { PATH: `${bin}:${process.env.PATH}`, PON_DOMAIN: 'pon.test', PAUSE: '0' }
  expect((await run('scripts/release.sh', ['wait'], more)).ok).toBe(true)
  expect(readFileSync(join(bin, 'curl.count'), 'utf8')).toHaveLength(20)

  writeFileSync(join(bin, 'curl'), '#!/bin/bash\necho old\n')
  expect((await run('scripts/release.sh', ['wait'], more)).ok, '届かなければ、止まる').toBe(false)
  rmSync(bin, { recursive: true })
})

test('ログを、起きた順の文で出す', async () => {
  const more = { PON_DB_ID: id('d') }
  expect(await run('scripts/log.mjs', [], more)).toEqual({ ok: true, output: 'ログはまだ無い' })
  expect(asked[0]?.url).toMatch(/\/d1\/database\/dddddddd-0000-4000-8000-000000000000\/query$/)
  expect(asked[0]?.body).toContain("date('now', '-7 days')")

  const { what, ...detail } = notes.start
  logged = [{ device: batch.device, n: 1, at: 0, what, detail: JSON.stringify(detail) }]
  const { ok, output } = await run('scripts/log.mjs', ['30'], more)
  expect(ok).toBe(true)
  expect(output).toMatch(/^■ 端末 3f0c2f0e\n.*開いた（版 573d9a0、画面 800×1180）$/)
  expect(asked[1]?.body).toContain("date('now', '-30 days')")

  // 「わかりにくい」だけを出す時も、日数は同じように渡せる
  expect(await run('scripts/log.mjs', ['--unclear', '30'], more)).toEqual({
    ok: true,
    output: '「わかりにくい」は、まだ無い',
  })
  expect(asked[2]?.body).toContain("date('now', '-30 days')")
})
test('日数が数でなければ、何も頼まずに止まる', async () => {
  expect((await run('scripts/log.mjs', ["1') OR 1=1 --"], { PON_DB_ID: id('d') })).ok).toBe(false)
  expect((await run('scripts/log.mjs', [], { PON_DB_ID: '' })).ok).toBe(false)
  expect(asked).toEqual([])
})

test('招待の道具が作るリンクを、受け口が受け付ける。取り消すと、その端末は消える', async () => {
  const site = startWorker()
  const invite = async (...args: string[]) => {
    asked = []
    const done = await run('scripts/invite.mjs', args, { PON_DB_ID: id('d'), PON_DOMAIN: 'pon.test' })
    const sql = asked.map(({ body }) => (body ? String(JSON.parse(body).sql) : '')).filter(Boolean)
    return { ...done, sql }
  }
  const made = await invite('子どものタブレット')
  const code = made.output.match(/^https:\/\/pon\.test\/#join=([\w-]{43})$/m)?.[1]
  expect(made.sql).toHaveLength(1)
  expect(made.sql[0], '合言葉そのものは送らない').not.toContain(code)
  site.db.exec(made.sql[0] ?? '')
  expect((await site.call('/api/join', 'POST', { code })).status).toBe(204)

  // 無い名前を取り消したら、取り消したと言わない
  expect((await invite('--stop', '子どものタブレット')).ok).toBe(false)
  logged = [{ name: '子どものタブレット' } as unknown as Row]
  const stopped = await invite('--stop', '子どものタブレット')
  expect(stopped.ok).toBe(true)
  site.db.exec(stopped.sql[0] ?? '')
  expect(site.db.prepare('SELECT count(*) AS n FROM member').get()).toMatchObject({ n: 0 })

  for (const name of ["a'b", 'a b', '', 'x'.repeat(21)])
    expect(await invite(name)).toMatchObject({ ok: false, sql: [] })
})
