// 記録のまとめを、鍵を持つ相手だけが読めること。渡すのは、招待した子の数だけ
import { createHash } from 'node:crypto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Note } from '../src/record/log'
import { COURSES } from '../src/lessons'
import { startWorker } from './worker'

const KEY = 'k'.repeat(64)
const hash = (text: string) => createHash('sha256').update(text).digest('hex')
const [A, B, C] = ['device-a', 'device-b', 'device-c'] as const
const [first, second] = COURSES['1'].skills
if (!first || !second) throw new Error('種類が足りない')

let site: ReturnType<typeof startWorker>
beforeEach(() => {
  last.clear()
  // 日本の 12月30日 8時
  vi.useFakeTimers({ now: new Date('2026-12-29T23:00:00Z'), toFake: ['Date'] })
  site = startWorker()
  site.db.prepare('INSERT INTO reader VALUES (?, ?)').run('kyaro', hash(KEY))
  for (const [name, device] of [
    ['いち', A],
    ['に', B],
  ] as const) {
    site.db.prepare("INSERT INTO member VALUES (?, NULL, ?, date('now'))").run(name, name)
    site.db.prepare('INSERT INTO player VALUES (?, ?, NULL)').run(name, device)
  }
})
afterEach(() => void vi.useRealTimers())

/** 番号は端末ごとに1から。どの端末にも同じ番号がある */
const last = new Map<string, number>()
function log(device: string, at: string, notes: Note[]) {
  for (const { what, ...detail } of notes) {
    const n = (last.get(device) ?? 0) + 1
    last.set(device, n)
    site.db
      .prepare("INSERT INTO log (device, n, at, what, detail, received) VALUES (?, ?, ?, ?, ?, date('now'))")
      .run(device, n, Date.parse(at), what, JSON.stringify(detail))
  }
}
const asked = (skill: string): Note => ({
  what: 'question',
  course: '1',
  skill,
  thing: 'ドーナツ',
  seed: 7,
  print: 1,
  right: false,
})
const read = (query = '', key: string | null = KEY, method = 'GET') =>
  site.fetch(
    new Request(`http://pon/api/report${query}`, {
      method,
      headers: { ...(key && { authorization: `Bearer ${key}` }) },
    }),
  )
const rows = async (query = '') => (await (await read(query)).json()).記録

test('鍵が無い、ちがう、消した相手には渡さない。読むほかは何もできない', async () => {
  log(A, '2026-12-29T12:00:00+09:00', [asked(first.id)])
  for (const key of [null, '', 'x', hash(KEY)]) {
    const refused = await read('', key)
    expect(refused.status, String(key)).toBe(401)
    expect(await refused.text()).toBe('')
  }
  expect((await read('', KEY, 'DELETE')).status).toBe(405)
  expect((await read('', KEY, 'POST')).status).toBe(405)
  const given = await read()
  expect(given.status).toBe(200)
  expect(given.headers.get('cache-control')).toBe('no-store')
  site.db.exec('DELETE FROM reader')
  expect((await read()).status).toBe(401)
})

test('1問ごとに起きたことを、子・日・種類ごとにまとめる', async () => {
  log(A, '2026-12-29T12:00:00+09:00', [
    { what: 'start', version: '573d9a0', width: 800, height: 1180 },
    // 問題の前に押した物は、どの問題にも数えない
    { what: 'press', button: 'unclear' },
    asked(first.id),
    { what: 'circle', line: 1, right: false },
    { what: 'circle', line: 0, right: false },
    { what: 'circle', line: 2, right: true },
    { what: 'choose', choice: 1, right: false },
    { what: 'choose', choice: 2, right: true },
    { what: 'teach', joke: 0 },
    { what: 'teach', joke: 1 },
    { what: 'teach', joke: 2 },
    { what: 'teach', joke: -1 },
    { what: 'phase', phase: 'praise' },
    asked(first.id),
    { what: 'phase', phase: 'lost' },
    { what: 'press', button: 'unclear' },
    { what: 'press', button: 'hold' },
    asked(second.id),
    { what: 'phase', phase: 'praise' },
  ])
  // 1人目が問題を解いている途中の番号で、2人目の問題が出る
  const opening: Note = { what: 'phase', phase: 'opening' }
  log(B, '2026-12-29T12:00:00+09:00', [
    ...Array.from({ length: 5 }, () => opening),
    asked(first.id),
    { what: 'phase', phase: 'praise' },
  ])
  const none = { 囲む所をまちがえた: 0, 答えをまちがえた: 0, わけをまちがえた: 0, 見のがした: 0, わかりにくい: 0 }
  const about = { 日: '2026-12-29', コース: COURSES['1'].name }
  const found = await rows()
  expect(found).toHaveLength(3)
  expect(found).toEqual(
    expect.arrayContaining([
      {
        ...about,
        子: 'いち',
        種類: first.teaching.learned,
        出た: 2,
        教えた: 1,
        囲む所をまちがえた: 2,
        答えをまちがえた: 1,
        わけをまちがえた: 3,
        見のがした: 1,
        わかりにくい: 1,
      },
      { ...about, 子: 'いち', 種類: second.teaching.learned, 出た: 1, 教えた: 1, ...none },
      { ...about, 子: 'に', 種類: first.teaching.learned, 出た: 1, 教えた: 1, ...none },
    ]),
  )
})

test('日は日本の日付。頼まれた日数だけを、古い順に返す', async () => {
  for (const at of ['2026-12-28T23:59:59', '2026-12-29T00:00:00', '2026-12-30T07:00:00', '2026-11-20T12:00:00'])
    log(A, `${at}+09:00`, [asked(first.id)])
  const days = async (query: string) => (await rows(query)).map((row: { 日: string }) => row.日)
  expect(await days('?days=1')).toEqual(['2026-12-30'])
  expect(await days('?days=2')).toEqual(['2026-12-29', '2026-12-30'])
  // 何も言わなければ30日
  expect(await days('')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30'])
  expect(await days('?days=180')).toEqual(['2026-11-20', '2026-12-28', '2026-12-29', '2026-12-30'])
  for (const wrong of ['0', '181', '1.5', 'x', '-1', '']) expect((await read(`?days=${wrong}`)).status, wrong).toBe(400)
})

test('招待していない端末と、招待を取り消した子の分は渡さない。端末の番号は、どこにも入れない', async () => {
  for (const device of [A, B, C]) log(device, '2026-12-29T12:00:00+09:00', [asked(first.id)])
  site.db.exec("DELETE FROM member WHERE name = 'に'")
  const text = await (await read()).text()
  expect(JSON.parse(text).記録.map((row: { 子: string }) => row.子)).toEqual(['いち'])
  expect(text).not.toMatch(/device-/)
  expect(JSON.parse(text)).toMatchObject({ きょう: '2026-12-30', 見方: expect.stringContaining('見のがした') })
})

test('もう無い種類は、記録の名前のまま渡す', async () => {
  log(A, '2026-12-29T12:00:00+09:00', [asked('mukashi')])
  expect(await rows()).toMatchObject([{ 種類: 'mukashi' }])
})
