// 朝7時に、きのう遊んだ端末にだけ、合図が1つ届くこと。送り先の Google の代わりに、受け取った物を控える
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { startWorker } from './worker'

const PLACE = 'https://fcm.googleapis.com'
const to = (name: string) => `${PLACE}/fcm/send/${name}`
/** 日本の 12月30日 朝7時 */
const SEVEN = new Date('2026-12-29T22:00:00Z')
const TEN_PAST = new Date('2026-12-29T22:10:00Z')
const [before, yesterday, today] = ['2026-12-28', '2026-12-29', '2026-12-30']

let { db, call, wake } = startWorker()
let rung: { name: string; init: RequestInit }[] = []
/** 宛先ごとの返事。0 はつながらない */
let answers: Record<string, number> = {}

beforeEach(() => {
  ;({ db, call, wake } = startWorker())
  rung = []
  answers = {}
  vi.useFakeTimers({ now: new Date('2026-12-29T09:00:00Z'), toFake: ['Date'] })
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const name = url.replace(to(''), '')
    rung.push({ name, init })
    const status = answers[name] ?? 201
    if (status === 0) throw new TypeError('つながらない')
    return new Response(null, { status })
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const book = async (name: string, day: string) =>
  (await call('/api/morning', 'POST', { endpoint: to(name), day })).status
const names = () => rung.map(({ name }) => name).toSorted()
const left = () =>
  db
    .prepare('SELECT endpoint, day FROM morning ORDER BY rowid')
    .all()
    .map((row) => `${String(row['endpoint']).replace(to(''), '')} ${row['day']}`)

test('きのう遊んだ端末にだけ送り、予約を消す。けさ遊んだ分は、あすの朝まで残す', async () => {
  expect(await book('a', yesterday)).toBe(204)
  await book('a', yesterday)
  await book('a', today)
  await book('b', yesterday)
  await book('c', today)
  await book('old', before)
  await wake(SEVEN)
  expect(names()).toEqual(['a', 'b'])
  expect(left()).toEqual([`a ${today}`, `c ${today}`])
  await wake(TEN_PAST)
  expect(names()).toEqual(['a', 'b'])
  await wake(new Date('2026-12-30T22:00:00Z'))
  expect(names()).toEqual(['a', 'a', 'b', 'c'])
  expect(left()).toEqual([])
})

test('送れなかった分だけを10分後にもう一度送る。もう無い宛先には送らない', async () => {
  answers = { busy: 429, down: 500, cut: 0, gone: 410, missing: 404 }
  for (const name of ['ok', ...Object.keys(answers)]) await book(name, yesterday)
  await wake(SEVEN)
  expect(rung).toHaveLength(6)
  rung = []
  answers = {}
  await wake(TEN_PAST)
  expect(names()).toEqual(['busy', 'cut', 'down'])
  expect(left()).toEqual([])
})

test('1回に送るのは45台まで。残りは10分後。先に入れた物だけが先に送られることはない', async () => {
  for (let index = 0; index < 50; index++) await book(`d${index}`, yesterday)
  await wake(SEVEN)
  expect(rung).toHaveLength(45)
  const first = Array.from({ length: 45 }, (_, index) => `d${index}`)
  expect(names()).not.toEqual(first.toSorted())
  await wake(TEN_PAST)
  expect(new Set(names()).size).toBe(50)
  expect(rung).toHaveLength(50)
})

test('中身は送らず、昼には捨ててもらう。渡した鍵で署名が確かめられる', async () => {
  const open = await (await call('/api/morning', 'GET')).text()
  expect(await (await call('/api/morning', 'GET')).text()).toBe(open)
  await book('a', yesterday)
  await wake(SEVEN)
  const init = rung[0]?.init
  expect(init?.method).toBe('POST')
  expect(init?.body).toBeUndefined()
  expect(init?.redirect).toBe('manual')
  const headers = new Headers(init?.headers)
  expect([headers.get('ttl'), headers.get('urgency'), headers.get('topic')]).toEqual(['18000', 'high', 'pon-morning'])

  const [, token = '', key] = headers.get('authorization')?.match(/^vapid t=([\w.-]+), k=([\w-]+)$/) ?? []
  expect(key).toBe(open)
  const [head = '', claims = '', mark = ''] = token.split('.')
  const read = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString())
  expect(read(head)).toEqual({ typ: 'JWT', alg: 'ES256' })
  // 24時間より先の期限は、断られる
  expect(read(claims)).toEqual({
    aud: PLACE,
    exp: SEVEN.getTime() / 1000 + 12 * 60 * 60,
    sub: expect.stringMatching(/^https:/),
  })
  const curve = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }
  const verifier = await crypto.subtle.importKey('raw', Buffer.from(open, 'base64url'), curve, false, ['verify'])
  const signed = new TextEncoder().encode(`${head}.${claims}`)
  expect(await crypto.subtle.verify(curve, verifier, Buffer.from(mark, 'base64url'), signed)).toBe(true)
})

test('7時を過ぎてから、きのうの分をもう一度預けに来ても、2通目は送らない', async () => {
  vi.setSystemTime(new Date(SEVEN.getTime() - 1))
  await book('a', yesterday)
  await wake(SEVEN)
  vi.setSystemTime(SEVEN)
  expect(await book('a', yesterday)).toBe(204)
  await wake(TEN_PAST)
  expect(names()).toEqual(['a'])
})

test('やめると、その宛先の予約だけが消える', async () => {
  for (const day of [yesterday, today]) await book('a', day)
  await book('b', yesterday)
  expect((await call('/api/morning', 'DELETE', { endpoint: to('a') })).status).toBe(204)
  expect(left()).toEqual([`b ${yesterday}`])
})

test.each([
  ['よその宛先', { endpoint: 'https://example.com/fcm/send/a', day: yesterday }],
  ['似せた宛先', { endpoint: 'https://fcm.googleapis.com.example.com/a', day: yesterday }],
  ['名前を付けた宛先', { endpoint: `${PLACE}@example.com/a`, day: yesterday }],
  ['鍵の無い道', { endpoint: 'http://fcm.googleapis.com/a', day: yesterday }],
  ['長すぎる宛先', { endpoint: to('a'.repeat(1000)), day: yesterday }],
  ['宛先でない物', { endpoint: 1, day: yesterday }],
  ['日付でない物', { endpoint: to('a'), day: "2026-12-29' --" }],
  ['無い日付', { endpoint: to('a'), day: '2026-12-99' }],
  ['先の日付', { endpoint: to('a'), day: '2027-01-15' }],
  ['空', null],
])('受け口は断る: %s', async (_, body) => {
  expect((await call('/api/morning', 'POST', body)).status).toBe(400)
  expect(left()).toEqual([])
})
test('受け口は、宛先でない物を消しに来ても断る', async () => {
  expect((await call('/api/morning', 'DELETE', { endpoint: '%' })).status).toBe(400)
  expect((await call('/api/morning', 'PUT', {})).status).toBe(405)
})
