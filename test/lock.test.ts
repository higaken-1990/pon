// 画面は、招待した端末だけが開ける。ほかの端末には、招待リンクを受けるページだけを返す
import { createHash } from 'node:crypto'
import { beforeEach, expect, test } from 'vitest'
import { startWorker } from './worker'

const CODE = 'c'.repeat(43)

let site: ReturnType<typeof startWorker>
let cookie: string
beforeEach(async () => {
  site = startWorker()
  const invite = createHash('sha256').update(CODE).digest('hex')
  site.db.prepare("INSERT INTO member VALUES ('tablet', ?, NULL, date('now'))").run(invite)
  const joined = await site.call('/api/join', 'POST', { code: CODE })
  cookie = joined.headers.get('set-cookie') ?? ''
})

const open = (path: string, headers: Record<string, string> = {}) =>
  site.fetch(new Request(`http://pon${path}`, { headers }))
const mine = () => ({ cookie: cookie.split(';')[0] ?? '' })

test.for(['/', '/index.html', '/index', '/key', '/nothing'])(
  '招待していない端末には、%s でも鍵のページを返し、覚えさせない',
  async (path) => {
    for (const headers of [{}, { 'sec-fetch-dest': 'document' }, { cookie: '__Host-pon=x' }]) {
      const page = await open(path, headers)
      // 2xx でなければ、Service Worker は取り置かない
      expect(page.status).toBe(401)
      expect(page.headers.get('cache-control')).toBe('no-store')
      expect(await page.text(), '中身は鍵のページ').toBe('/key')
    }
  },
)

test('招待した端末には、アプリを返し、開くたびに期限を延ばす', async () => {
  const page = await open('/', { ...mine(), 'sec-fetch-dest': 'document' })
  expect([page.status, await page.text()]).toEqual([200, '/'])
  expect(page.headers.get('set-cookie')).toBe(cookie)
})

test('取り消した端末には、鍵のページを返す', async () => {
  site.db.exec('DELETE FROM member')
  expect((await open('/', mine())).status).toBe(401)
})

test('画面のほかのファイルは、誰にでも配る。前の版の端末が、新しい版を受け取れるように', async () => {
  for (const path of [
    '/sw.js',
    '/morning.js',
    '/manifest.webmanifest',
    '/icon.png',
    '/faces/paku.png',
    '/assets/a.js',
  ]) {
    const file = await open(path)
    expect([file.status, await file.text()], path).toEqual([200, path])
  }
  // Service Worker が画面を取り置く時は、画面としてではなく、ファイルとして頼んでくる
  const kept = await open('/index.html', { 'sec-fetch-dest': 'empty' })
  expect([kept.status, await kept.text()]).toEqual([200, '/index.html'])
})
