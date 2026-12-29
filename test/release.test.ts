// 本番の版を調べて戻す手順（scripts/release.sh）。本物の cf を、偽の Cloudflare につないで動かす
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer, type Server } from 'node:http'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'

const id = (letter: string) => `${letter.repeat(8)}-0000-4000-8000-000000000000`
let server: Server
let released: string[][]
let asked: { method: string | undefined; url: string | undefined; body: string }[]

beforeEach(async () => {
  asked = []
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
      const result = request.method === 'POST' ? {} : { deployments }
      response.setHeader('content-type', 'application/json')
      response.end(JSON.stringify({ success: true, errors: [], messages: [], result }))
    })
  }).listen(0)
  await once(server, 'listening')
})
afterEach(() => void server.close())

async function release(...args: string[]) {
  const address = server.address()
  const port = typeof address === 'object' ? address?.port : 0
  const root = join(import.meta.dirname, '..')
  const child = spawn(join(root, 'scripts/release.sh'), args, {
    cwd: root,
    env: {
      ...process.env,
      CF_SEND_TELEMETRY: 'false',
      CLOUDFLARE_API_BASE_URL: `http://localhost:${port}/client/v4`,
      CLOUDFLARE_API_TOKEN: 'fake',
      CLOUDFLARE_ACCOUNT_ID: '0'.repeat(32),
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
] as const)('%s', { timeout: 30_000 }, async ([, list, now, last]) => {
  released = list.map((versions) => [...versions])
  expect(await release('now')).toEqual({ ok: true, output: id(now) })
  expect(await release('last')).toEqual({ ok: true, output: id(last) })
})

test('前の版が無ければ、止まる', { timeout: 30_000 }, async () => {
  released = [['a']]
  expect((await release('last')).ok).toBe(false)
  released = []
  expect((await release('now')).ok).toBe(false)
})

test('選んだ版に、全部の人を戻す', { timeout: 30_000 }, async () => {
  released = []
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

test('戻す版が空や変な字なら、何も頼まずに止まる', { timeout: 30_000 }, async () => {
  released = []
  for (const strange of ['', 'null', `${id('a')}","percentage":0},{"version_id":"${id('b')}`])
    expect((await release('back', strange)).ok).toBe(false)
  expect(asked).toEqual([])
})
