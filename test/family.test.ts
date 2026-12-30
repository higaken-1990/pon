// 招待した端末だけが、宿題の紙を Discord に送れること。Discord だけは作り物
import { createHash } from 'node:crypto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { wrapJpegAsPdf } from '../src/scenes/homework/pdf'
import { startWorker } from './worker'

const NOW = new Date('2026-12-30T00:00:00Z')
const PLACE = 'https://discord.test/hook'
const CODE = 'c'.repeat(43)
const PDF = '%PDF-1.4 なかみ'
const hash = (text: string) => createHash('sha256').update(text).digest('hex')

let site: ReturnType<typeof startWorker>
let posted: { url: string; form: FormData }[]
let discord: () => Response | Promise<Response>
beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  site = startWorker()
  posted = []
  discord = () => new Response('{}', { status: 200 })
  vi.stubGlobal('fetch', async (url: string, { body }: { body: FormData }) => {
    posted.push({ url, form: body })
    return discord()
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const invite = (name: string, code: string, made = "date('now')") =>
  site.db.prepare(`REPLACE INTO member VALUES (?, ?, NULL, ${made})`).run(name, hash(code))
const setPlace = () => site.db.prepare('INSERT INTO discord (id, url) VALUES (1, ?)').run(PLACE)
const join = (code: unknown) => site.call('/api/join', 'POST', { code })
const cookieOf = (response: Response) => response.headers.get('set-cookie')?.split(';')[0] ?? ''
const send = (cookie: string, { day = '2026-01-09', body = PDF as BodyInit, type = 'application/pdf' } = {}) =>
  site.fetch(
    new Request(`http://pon/api/sheet?day=${day}`, { method: 'POST', headers: { 'content-type': type, cookie }, body }),
  )

test('招待リンクは1度だけ使え、受けた端末の紙が、日付つきで Discord に届く', async () => {
  setPlace()
  invite('tablet', CODE)
  const joined = await join(CODE)
  expect(joined.status).toBe(204)
  expect(joined.headers.get('set-cookie')).toMatch(
    /^__Host-pon=[\w-]{72}; Path=\/; Max-Age=34560000; Secure; HttpOnly; SameSite=Lax$/,
  )
  expect((await join(CODE)).status).toBe(403)

  const sent = await send(`other=1; ${cookieOf(joined)}`)
  expect(sent.status).toBe(204)
  // 送るたびに、期限が延びる
  expect(sent.headers.get('set-cookie')).toBe(joined.headers.get('set-cookie'))
  const [{ url, form } = { url: '', form: new FormData() }] = posted
  expect(url).toBe(`${PLACE}?wait=true`)
  expect(JSON.parse(String(form.get('payload_json')))).toEqual({
    content: 'tabletの 1月9日の 宿題の紙です。',
    allowed_mentions: { parse: [] },
  })
  const file = form.get('files[0]') as File
  expect([file.name, file.type, await file.text()]).toEqual(['pon-2026-01-09.pdf', 'application/pdf', PDF])
  // 絵が見つからない PDF でも、紙は届ける
  expect(form.has('files[1]')).toBe(false)
})

test('開かなくても見えるように、PDF の中の絵も、そのまま添える', async () => {
  setPlace()
  invite('tablet', CODE)
  const jpeg = new Uint8Array([0xff, 0xd8, 0, 10, 13, 0x80, 0xfe, ...Array(2000).fill(7), 0xff, 0xd9])
  const pdf = wrapJpegAsPdf(jpeg, 2480, 3508)
  expect((await send(cookieOf(await join(CODE)), { body: pdf })).status).toBe(204)
  const form = posted[0]?.form ?? new FormData()
  const [paper, picture] = ['files[0]', 'files[1]'].map((name) => form.get(name) as File)
  expect([paper?.name, paper?.size]).toEqual(['pon-2026-01-09.pdf', pdf.size])
  expect([picture?.name, picture?.type]).toEqual(['pon-2026-01-09.jpg', 'image/jpeg'])
  expect([...new Uint8Array((await picture?.arrayBuffer()) ?? [])]).toEqual([...jpeg])
})

test('合言葉も端末の印も、そのままの形では残さない', async () => {
  invite('tablet', CODE)
  const token = cookieOf(await join(CODE)).replace('__Host-pon=', '')
  const rows = site.db
    .prepare('SELECT * FROM member')
    .all()
    .map((row) => ({ ...row }))
  expect(rows).toEqual([{ name: 'tablet', invite: null, token: hash(token), made: '2026-12-30' }])
})

test('招待は7日まで。ちがう合言葉と、おかしな形は断る', async () => {
  invite('eight', 'a'.repeat(43), "date('now', '-8 days')")
  invite('seven', 'b'.repeat(43), "date('now', '-7 days')")
  expect((await join('a'.repeat(43))).status).toBe(403)
  expect((await join('b'.repeat(43))).status).toBe(204)
  expect((await join('x'.repeat(43))).status).toBe(403)
  for (const code of ['', 'x', null, 5, `${'x'.repeat(42)}'`]) expect((await join(code)).status).toBe(400)
})

test('招待していない端末と、取り消した端末からは送らない', async () => {
  setPlace()
  invite('tablet', CODE)
  const cookie = cookieOf(await join(CODE))
  for (const other of ['', '__Host-pon=', '__Host-pon=x', cookie.replace('__Host-pon', 'pon'), `x${cookie}`])
    expect((await send(other)).status, other).toBe(401)
  // 同じ名前で招待し直すと、前の端末は使えなくなる
  invite('tablet', 'n'.repeat(43))
  expect((await send(cookie)).status).toBe(401)
  expect(posted).toEqual([])
})

test('PDF のほか、おかしな日付、大きすぎる物は送らない', async () => {
  setPlace()
  invite('tablet', CODE)
  const cookie = cookieOf(await join(CODE))
  expect((await send(cookie, { body: '<html>' })).status).toBe(400)
  for (const day of ['', '12-09', '2026-12-09@everyone']) expect((await send(cookie, { day })).status).toBe(400)
  expect((await send(cookie, { type: 'application/json' })).status).toBe(415)
  expect((await send(cookie, { body: PDF.padEnd(5_000_001) })).status).toBe(413)
  expect((await site.call('/api/sheet', 'GET')).status).toBe(405)
  expect(posted).toEqual([])
})

test('送り先が無い時と消された時は 503、断られた時は 502、返事が無い時は 504', async () => {
  invite('tablet', CODE)
  const cookie = cookieOf(await join(CODE))
  expect((await send(cookie)).status).toBe(503)
  setPlace()
  for (const [status, answer] of [
    [401, 503],
    [403, 502],
    [404, 503],
    [429, 502],
    [500, 502],
  ] as const) {
    discord = () => new Response(null, { status })
    expect((await send(cookie)).status, String(status)).toBe(answer)
  }
  discord = () => Promise.reject(new TypeError('切れた'))
  expect((await send(cookie)).status).toBe(504)
})
