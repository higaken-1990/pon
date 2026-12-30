// 遊んだ翌朝に、招待した端末の子を1人ずつ、Discord でほめること。Discord だけは作り物
import { createHash } from 'node:crypto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Line, Note } from '../src/record/log'
import { startWorker } from './worker'

const PLACE = 'https://discord.test/hook'
/** 日本の 12月30日 朝7時 */
const SEVEN = new Date('2026-12-29T22:00:00Z')
const TEN_PAST = new Date('2026-12-29T22:10:00Z')
const [A, B] = ['a', 'b'].map((c) => `${c.repeat(8)}-aaaa-4aaa-8aaa-${c.repeat(12)}`) as [string, string]
const hash = (text: string) => createHash('sha256').update(text).digest('hex')

let site: ReturnType<typeof startWorker>
let posted: { url: string; type: string; body: { content: string } }[]
let statuses: number[]
beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-29T09:00:00Z'), toFake: ['Date'] })
  vi.spyOn(console, 'error').mockImplementation(() => {})
  site = startWorker()
  site.db.prepare('INSERT INTO discord (id, url) VALUES (1, ?)').run(PLACE)
  posted = []
  statuses = []
  vi.stubGlobal('fetch', async (url: string, { body, headers }: { body: string; headers: Record<string, string> }) => {
    const status = statuses.shift() ?? 200
    if (status === 0) throw new TypeError('つながらない')
    if (status < 300) posted.push({ url, type: headers['content-type'] ?? '', body: JSON.parse(body) })
    return new Response(null, { status })
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** 端末の印。Cookie には英数字しか入らない */
const tokenOf = (name: string) => hash(`token ${name}`)
const member = (name: string) =>
  site.db.prepare("REPLACE INTO member VALUES (?, NULL, ?, date('now'))").run(name, hash(tokenOf(name)))
const question = (skill: string): Note => ({
  what: 'question',
  course: '1',
  skill,
  thing: 'ドーナツ',
  seed: 7,
  print: 1,
  right: false,
})
const praise: Note = { what: 'phase', phase: 'praise' }
let n = 0
async function send(name: string | null, device: string, notes: Note[], at: string) {
  const lines: Line[] = notes.map((note) => ({ ...note, n: ++n, at: Date.parse(at) }))
  const response = await site.fetch(
    new Request('http://pon/api/log', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(name && { cookie: `__Host-pon=${tokenOf(name)}` }) },
      body: JSON.stringify({ device, lines }),
    }),
  )
  expect(response.status).toBe(204)
}
const NOON = '2026-12-29T12:00:00+09:00'
/** skills を1問ずつ教えたログを、その名前の端末から送る */
const play = (name: string | null, device: string, skills: string[], at = NOON) =>
  send(
    name,
    device,
    skills.flatMap((skill): Note[] => [question(skill), { what: 'phase', phase: 'asking' }, praise]),
    at,
  )
const said = () => posted.map(({ body }) => body.content)
const heads = () => said().map((text) => text.split('\n')[0])

test('きのう教えた子を、1人に1通ずつほめる。教えた数と、教えたことの名前を言う', async () => {
  member('いち')
  member('に')
  await play('いち', A, ['tasu', 'hiku', 'hiku'])
  await play('に', B, ['tasu'])
  await site.wake(SEVEN)
  expect(heads()).toEqual([
    '**いちせんせい、きのうは 3もん おしえてくれて ありがとう！**',
    '**にせんせい、きのうは 1もん おしえてくれて ありがとう！**',
  ])
  expect(said()[0]).toContain('「くりさがり」と 「くりあがり」')
  expect(said()[1]).toContain('「くりあがり」')
  expect(said()[1]).not.toContain('くりさがり')
  expect(posted[0]).toMatchObject({
    url: `${PLACE}?wait=true`,
    type: 'application/json',
    body: { allowed_mentions: { parse: [] } },
  })
  // 同じ朝に、同じほめ言葉が並ばない
  const [first, second] = said().map((text) => text.split('\n').slice(2))
  expect(first).toHaveLength(2)
  for (const line of first ?? []) expect(second).not.toContain(line)
  await site.wake(TEN_PAST)
  expect(posted).toHaveLength(2)
})

test('日本の日付で数える。きのうの分だけで、次の朝にはまた届く', async () => {
  member('いち')
  await play('いち', A, ['tasu'], '2026-12-28T23:59:59+09:00')
  await play('いち', A, ['tasu'], '2026-12-29T00:00:00+09:00')
  await play('いち', A, ['tasu'], '2026-12-29T23:59:59+09:00')
  await play('いち', A, ['tasu', 'tasu', 'tasu'], '2026-12-30T00:00:00+09:00')
  await site.wake(SEVEN)
  await site.wake(new Date('2026-12-30T22:00:00Z'))
  expect(heads()).toEqual([
    '**いちせんせい、きのうは 2もん おしえてくれて ありがとう！**',
    '**いちせんせい、きのうは 3もん おしえてくれて ありがとう！**',
  ])
})

test('その日のポンの名前で言う。顔の絵は、登録してあれば付ける', async () => {
  member('いち')
  await play('いち', A, ['tasu'])
  await site.wake(SEVEN)
  site.db.exec("UPDATE discord SET face = 'https://face.test/icon.png'; UPDATE player SET cheered = NULL")
  await site.wake(TEN_PAST)
  const [plain, faced] = posted.map(({ body }) => body)
  expect(plain).toMatchObject({ username: 'ぱくポン' })
  expect(plain).not.toHaveProperty('avatar_url')
  expect(faced).toMatchObject({ username: 'ぱくポン', avatar_url: 'https://face.test/faces/paku.png' })
})

test('遊んだ子だけに送る。前の並びの子が遊んでいなくても、後の子に届く', async () => {
  for (const [name, device, skills] of [
    ['いち', A, []],
    ['に', B, ['tasu']],
  ] as const) {
    member(name)
    await send(name, device, [question('tasu'), ...skills.map((): Note => praise)], NOON)
  }
  await site.wake(SEVEN)
  expect(heads()).toEqual(['**にせんせい、きのうは 1もん おしえてくれて ありがとう！**'])
})

test('教えなかった子と、招待していない端末のことは、何も言わない', async () => {
  member('いち')
  await send('いち', A, [question('tasu'), { what: 'phase', phase: 'asking' }], NOON)
  await play(null, B, ['tasu'])
  await play('しらない', B, ['tasu'])
  await site.wake(SEVEN)
  expect(posted).toEqual([])
})

test('断られた子の分だけを、10分後にもう一度送る', async () => {
  for (const [name, device] of [
    ['いち', A],
    ['に', B],
  ] as const) {
    member(name)
    await play(name, device, ['tasu'])
  }
  for (const failed of [429, 0]) {
    site.db.exec('UPDATE player SET cheered = NULL')
    posted = []
    statuses = [failed]
    await site.wake(SEVEN)
    expect(heads(), String(failed)).toEqual(['**にせんせい、きのうは 1もん おしえてくれて ありがとう！**'])
    await site.wake(TEN_PAST)
    expect(heads(), String(failed)).toEqual([
      '**にせんせい、きのうは 1もん おしえてくれて ありがとう！**',
      '**いちせんせい、きのうは 1もん おしえてくれて ありがとう！**',
    ])
  }
})

test('送り先が無い朝は送らず、登録した後の10分後に送る', async () => {
  member('いち')
  await play('いち', A, ['tasu'])
  site.db.exec('DELETE FROM discord')
  await site.wake(SEVEN)
  site.db.prepare('INSERT INTO discord (id, url) VALUES (1, ?)').run(PLACE)
  await site.wake(TEN_PAST)
  expect(posted).toHaveLength(1)
})

test('招待を取り消した子と、記録を消した子のことは言わず、結びつきも残さない', async () => {
  for (const [name, device] of [
    ['いち', A],
    ['に', B],
  ] as const) {
    member(name)
    await play(name, device, ['tasu'])
  }
  site.db.exec("DELETE FROM member WHERE name = 'いち'")
  const forget = () => site.call('/api/log', 'DELETE', { device: B })
  expect((await forget()).status).toBe(204)
  // 消した後に着いた送信で、また結びつかない
  await play('に', B, ['tasu'])
  await site.wake(SEVEN)
  expect(posted).toEqual([])
  expect(site.db.prepare('SELECT * FROM player').all()).toEqual([])
})

test('端末の番号や呼び名が変わっても、1人に1通。今の呼び名で言う', async () => {
  member('いち')
  await play('いち', A, ['hiku'])
  await play('いち', B, ['tasu', 'tasu'])
  await site.wake(SEVEN)
  expect(heads()).toEqual(['**いちせんせい、きのうは 2もん おしえてくれて ありがとう！**'])
  posted = []
  member('に')
  await play('に', B, ['tasu'], '2026-12-30T12:00:00+09:00')
  await site.wake(new Date('2026-12-30T22:00:00Z'))
  expect(heads()).toEqual(['**にせんせい、きのうは 1もん おしえてくれて ありがとう！**'])
})

test('1回に送るのは4人まで。残りは10分後', async () => {
  for (let index = 0; index < 5; index++) {
    member(`c${index}`)
    await play(`c${index}`, A.replace('aaaaaaaa', `aaaaaaa${index}`), ['tasu'])
  }
  await site.wake(SEVEN)
  expect(posted).toHaveLength(4)
  await site.wake(TEN_PAST)
  expect(new Set(heads()).size).toBe(5)
})

test('ほめるのに転んでも、朝の通知は届く。逆も同じ', async () => {
  member('いち')
  await play('いち', A, ['tasu'])
  const endpoint = 'https://fcm.googleapis.com/fcm/send/a'
  await site.call('/api/morning', 'POST', { endpoint, day: '2026-12-29' })
  const urls: string[] = []
  vi.stubGlobal('fetch', async (url: string) => {
    urls.push(url)
    return new Response(null, { status: 200 })
  })
  site.db.exec('ALTER TABLE player RENAME TO broken')
  await expect(site.wake(SEVEN)).rejects.toThrow('player')
  expect(urls).toEqual([endpoint])
  site.db.exec('ALTER TABLE broken RENAME TO player; ALTER TABLE morning RENAME TO gone')
  await expect(site.wake(TEN_PAST)).rejects.toThrow('morning')
  expect(urls).toEqual([endpoint, `${PLACE}?wait=true`])
})
