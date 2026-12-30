// Discord でポンと話す「/ポン」。Discord から来た物だけに、決めたチャンネルでだけ答え、AI には教えた数だけを見せること
import { generateKeyPairSync, sign } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Note } from '../src/record/log'
import { FORMS } from '../src/game/growth'
import { LINES } from '../src/game/lines'
import { COURSES } from '../src/lessons'
import { startWorker } from './worker'

const { privateKey, publicKey } = generateKeyPairSync('ed25519')
const KEY = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('hex')
const [first, second] = COURSES['1'].skills
if (!first || !second) throw new Error('種類が足りない')
const ROOM = '100'
const [A, B] = ['device-a', 'device-b'] as const

const [HOOK, FACE] = ['https://discord.test/hook', 'https://pon.test/icon.png']
const WAITING = 'https://discord.com/api/v10/webhooks/app/token/messages/@original'
const ROOT = join(import.meta.dirname, '..')
const LATER = { type: 5, data: { flags: 64 } }
const says = (content: string | null) => ({ choices: [{ message: { content } }] })
const ai = vi.fn<(model: string, input: unknown, options?: { signal?: AbortSignal }) => Promise<unknown>>()
const discord = vi.fn<typeof fetch>()
let site: ReturnType<typeof startWorker>
beforeEach(() => {
  last.clear()
  // 日本の 12月30日 水曜日 8時
  vi.useFakeTimers({ now: new Date('2026-12-29T23:00:00Z'), toFake: ['Date'] })
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  ai.mockReset().mockResolvedValue(says('6もん おしえたよ。'))
  discord.mockReset().mockImplementation(async () => new Response())
  vi.stubGlobal('fetch', discord)
  site = startWorker({ run: ai })
  site.db.prepare('INSERT INTO kyaro VALUES (1, ?, ?)').run(KEY, ROOM)
  site.db.prepare('INSERT INTO discord (id, url, face) VALUES (1, ?, ?)').run(HOOK, FACE)
  for (const [name, device] of [
    ['いち', A],
    ['に', B],
  ] as const) {
    site.db.prepare("INSERT INTO member VALUES (?, NULL, ?, date('now'))").run(name, name)
    site.db.prepare('INSERT INTO player VALUES (?, ?, NULL)').run(name, device)
  }
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const last = new Map<string, number>()
function log(device: string, day: string, notes: Note[]) {
  for (const { what, ...detail } of notes) {
    const n = (last.get(device) ?? 0) + 1
    last.set(device, n)
    site.db
      .prepare("INSERT INTO log (device, n, at, what, detail, received) VALUES (?, ?, ?, ?, ?, date('now'))")
      .run(device, n, Date.parse(`${day}T07:00:00+09:00`), what, JSON.stringify(detail))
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
const taught = (skill: string): Note[] => [asked(skill), { what: 'phase', phase: 'praise' }]

const TIME = '1798585200'
function send(body: unknown, { by = privateKey, time = TIME, method = 'POST' } = {}) {
  const text = JSON.stringify(body)
  return site.fetch(
    new Request('http://pon/api/kyaro', {
      method,
      headers: {
        'x-signature-ed25519': sign(null, Buffer.from(TIME + text), by).toString('hex'),
        'x-signature-timestamp': time,
      },
      ...(method === 'POST' && { body: text }),
    }),
  )
}
const command = (value: unknown, where: object = { channel_id: ROOM }) => ({
  type: 2,
  application_id: 'app',
  token: 'token',
  data: { name: 'ポン', options: [{ name: 'はなすこと', value }] },
  ...where,
})
async function ask(value: string, where?: object) {
  const response = await send(command(value, where))
  await site.rest()
  return response.json()
}
const shown = () => {
  const [, input] = ai.mock.lastCall ?? []
  return input as { messages: { role: string; content: string }[] }
}
const note = () => shown().messages[0]?.content.split('\n\n').at(-1)
/** Discord に頼んだことを、頼んだ順に */
const sent = () =>
  discord.mock.calls.map(([url, init]) => ({
    url,
    method: init?.method,
    ...(init?.body && { body: JSON.parse(String(init.body)) }),
  }))
const answer = () => sent().find(({ method }) => method === 'POST')?.body.content

test('Discord の印が無い、ちがう鍵、時刻や中身を変えた物は断り、AI を呼ばない', async () => {
  const { privateKey: other } = generateKeyPairSync('ed25519')
  expect((await send({ type: 1 }, { by: other })).status).toBe(401)
  expect((await send({ type: 1 }, { time: '1798585201' })).status).toBe(401)
  expect((await site.call('/api/kyaro', 'POST', command('なに？'))).status).toBe(401)
  expect((await send({ type: 1 }, { method: 'GET' })).status).toBe(405)
  expect((await send({ type: 1, long: 'あ'.repeat(100_000) })).status).toBe(413)
  site.db.exec('DELETE FROM kyaro')
  expect((await send({ type: 1 })).status).toBe(401)
  await site.rest()
  expect(ai).not.toHaveBeenCalled()
})

test('Discord の確かめに答える。知らない頼みと、質問の無い頼みは断る', async () => {
  expect(await (await send({ type: 1 })).json()).toEqual({ type: 1 })
  expect((await send({ ...command('なに？'), type: 3 })).status).toBe(400)
  expect((await send(command(5))).status).toBe(400)
  expect((await send({ type: 2, channel_id: ROOM })).status).toBe(400)
  expect(ai).not.toHaveBeenCalled()
})

test('聞いた人にだけ「考え中」を見せ、ポンの名前と顔で、質問を付けて答えてから、「考え中」を消す', async () => {
  expect(await ask('いちは\nきのう  何問？')).toEqual(LATER)
  expect(sent()).toEqual([
    {
      url: `${HOOK}?wait=true`,
      method: 'POST',
      // 誰も呼び出さず、リンクの中身も出さない
      body: {
        username: 'ぱくポン',
        avatar_url: 'https://pon.test/faces/paku.png',
        content: '> いちは きのう 何問？\n6もん おしえたよ。',
        allowed_mentions: { parse: [] },
        flags: 4,
      },
    },
    { url: WAITING, method: 'DELETE' },
  ])
  expect(shown().messages[1]).toEqual({ role: 'user', content: 'いちは きのう 何問？' })
  expect(shown()).toMatchObject({ chat_template_kwargs: { enable_thinking: false } })
  expect(ai.mock.lastCall?.[2]?.signal).toBeInstanceOf(AbortSignal)
  expect(console.error).not.toHaveBeenCalled()
})

test('自分をポンだと思っている。口ぐせは、アプリのせりふから3つ見せる', async () => {
  vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.5).mockReturnValueOnce(0.999_999)
  await ask('だれ？')
  const [rules] = shown().messages
  expect(rules?.content).toMatch(/^あなたは「ポン」。/)
  // 顔と同じ姿だと思っている
  expect(rules?.content).toContain(`「${FORMS.paku.name}」`)
  expect(rules?.content).toContain(`「${FORMS.paku.line}」`)
  const lines = [...LINES.proud, ...LINES.understood, ...LINES.thanks]
  const habits = [lines[0], lines[Math.floor(lines.length / 2)], lines.at(-1)].map((one) => `「${one}」`).join(' ')
  expect(rules?.content).toContain(`つかっても よい: ${habits}\n`)
})

test('AI が考えている間に、「考え中」を返し終わる', async () => {
  const { promise, resolve } = Promise.withResolvers<unknown>()
  ai.mockReturnValue(promise)
  expect(await (await send(command('なに？'))).json()).toEqual(LATER)
  expect(discord).not.toHaveBeenCalled()
  resolve(says('はい'))
  await site.rest()
  expect(answer()).toBe('> なに？\nはい')
})

test('日本の日付が変わると、別のポンになる。どのポンも、今の姿で、顔の絵がある', async () => {
  const seen: { name: string; face: string }[] = []
  // 日本の夜中の0時をまたぐ
  for (const at of ['2026-12-30T14:59:59Z', '2026-12-30T15:00:00Z', '2026-12-31T15:00:00Z', '2027-01-01T15:00:00Z']) {
    vi.setSystemTime(new Date(at))
    discord.mockClear()
    await ask('だれ？')
    const says = sent()[0]?.body
    seen.push({ name: says?.username, face: new URL(says?.avatar_url).pathname })
  }
  expect(new Set(seen.map(({ name }) => name)).size).toBe(4)
  for (const { name, face } of seen) {
    const [id, form] = Object.entries(FORMS).find(([, one]) => one.name === name) ?? []
    expect(form?.level).toBe(0)
    expect(face).toBe(`/faces/${id}.png`)
    expect(existsSync(join(ROOT, 'public', face))).toBe(true)
  }
})

test('アプリのアイコンは、今の絵から作ってある（落ちたら npm run faces）', () => {
  const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')
  const inside = read('src/parts/pictures/paku.svg').trim().replace('<svg ', '')
  expect(read('public/icon.svg')).toContain(inside)
})

test('答えるのは、決めたチャンネルだけ', async () => {
  const refused = { type: 4, data: { flags: 64, content: expect.stringContaining('ここには いません') } }
  expect(await ask('なに？', { channel_id: '200' })).toEqual(refused)
  expect(await ask('なに？', {})).toEqual(refused)
  expect(ai).not.toHaveBeenCalled()
})

test('続けて聞かれすぎたら、AI を呼ばずに休む', async () => {
  site.tired()
  expect(await ask('なに？')).toEqual({ type: 4, data: { flags: 64, content: expect.stringContaining('1分') } })
  expect(ai).not.toHaveBeenCalled()
})

test('AI に見せるのは、足し終わった教えた数だけ。まちがえた数、きのうまでの教えなかった日、端末の番号は渡さない', async () => {
  log(A, '2026-12-22', taught(second.id))
  log(A, '2026-12-23', taught(second.id))
  log(A, '2026-12-24', taught(second.id))
  log(A, '2026-12-29', [
    ...taught(first.id),
    ...taught(second.id),
    ...taught(second.id),
    asked(first.id),
    { what: 'circle', right: false } as Note,
    { what: 'phase', phase: 'lost' },
  ])
  log(B, '2026-12-28', [asked(first.id)])
  log(B, '2026-12-30', taught(first.id))
  await ask('なに？')
  const [one, two] = [first.teaching.learned, second.teaching.learned]
  expect(note()).toBe(
    [
      'きょう 12月30日 水曜日',
      'きろく（ポンに おしえてくれた数）:',
      '【いち】',
      '- きょう 12月30日 水曜日: まだ これから',
      `- きのう 12月29日 火曜日: 3もん（${two} 2、${one} 1）`,
      `- 12月24日 木曜日: 1もん（${two} 1）`,
      `- この7日の 合計: 4もん（${two} 3、${one} 1）`,
      `- これまで ぜんぶの 合計: 6もん（${two} 5、${one} 1）`,
      '【に】',
      `- きょう 12月30日 水曜日: 1もん（${one} 1）`,
      `- この7日の 合計: 1もん（${one} 1）`,
      `- これまで ぜんぶの 合計: 1もん（${one} 1）`,
      '【みんな あわせて】',
      '- これまで ぜんぶの 合計: 7もん',
    ].join('\n'),
  )
})

test('1人だけなら「みんな」の合計は付けない。古い記録だけなら「この7日」も付けない', async () => {
  log(A, '2026-12-23', taught(first.id))
  await ask('なに？')
  expect(note()?.split('\n').slice(2)).toEqual([
    '【いち】',
    '- きょう 12月30日 水曜日: まだ これから',
    `- これまで ぜんぶの 合計: 1もん（${first.teaching.learned} 1）`,
  ])
})

test('だれも教えていなければ、まだ無いと渡す', async () => {
  await ask('なに？')
  expect(note()).toBe('きょう 12月30日 水曜日\nきろく（ポンに おしえてくれた数）:\nまだ ない')
})

test.each([
  ['AI が転んだ', () => ai.mockRejectedValue(new Error('4006')), '4006'],
  ['AI が空で返した', () => ai.mockResolvedValue(says(null)), '空'],
  ['AI がちがう形で返した', () => ai.mockResolvedValue({ response: 'x' }), '空'],
  ['Discord に断られた', () => discord.mockResolvedValueOnce(new Response(null, { status: 404 })), '404'],
])('%s時は、「考え中」のまま残さず、聞いた人にだけ伝える', async (_, breaks, why) => {
  breaks()
  await ask('ひみつの しつもん')
  expect(sent().at(-1)).toEqual({
    url: WAITING,
    method: 'PATCH',
    body: { content: expect.stringMatching(/また よんでください。$/) },
  })
  const said = JSON.stringify(vi.mocked(console.error).mock.calls)
  expect(said).toContain(why)
  expect(said).not.toContain('ひみつ')
})

test('長すぎる質問と答えは切る', async () => {
  ai.mockResolvedValue(says('い'.repeat(600)))
  await ask('あ'.repeat(300))
  expect(answer()).toBe(`> ${'あ'.repeat(200)}\n${'い'.repeat(500)}`)
})
