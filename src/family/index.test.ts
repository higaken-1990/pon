import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { inviteIn, isMember, join, sendSheet } from '.'

let store: Map<string, string>
let answers: number[]
let asked: { path: string; type: string | undefined; body: unknown }[]
beforeEach(() => {
  vi.useFakeTimers()
  store = new Map()
  answers = []
  asked = []
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  })
  vi.stubGlobal(
    'fetch',
    async (path: string, { headers, body }: { headers: Record<string, string>; body: unknown }) => {
      asked.push({ path, type: headers['content-type'], body })
      const status = answers.shift() ?? 0
      if (status === 0) throw new TypeError('電波が無い')
      return { status }
    },
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const pdf = new Blob(['%PDF-'])
const send = async () => {
  const sending = sendSheet(pdf, '2026-12-29')
  await vi.runAllTimersAsync()
  return sending
}

test('合言葉は、招待リンクの時だけ読む', () => {
  expect(inviteIn('#join=ab-_9')).toBe('ab-_9')
  for (const hash of ['', '#', '#join=', '#join=a b', '#x&join=ab', '#join=ab&x']) expect(inviteIn(hash)).toBeNull()
})

test('招待を受けた端末だけが、受けたことを覚える', async () => {
  for (const [status, result] of [
    [403, 'used'],
    [400, 'used'],
    [429, 'later'],
    [0, 'later'],
  ] as const) {
    answers = [status]
    expect(await join('ab')).toBe(result)
    expect(isMember()).toBe(false)
  }
  answers = [204]
  expect(await join('ab')).toBe('joined')
  expect(isMember()).toBe(true)
  expect(asked.at(-1)).toEqual({ path: '/api/join', type: 'application/json', body: '{"code":"ab"}' })
})

test('紙を日付つきで送る。混んでいたら、3度まで送る', async () => {
  answers = [502, 429, 204]
  expect(await send()).toBe('sent')
  expect(asked).toEqual(Array(3).fill({ path: '/api/sheet?day=2026-12-29', type: 'application/pdf', body: pdf }))
  answers = [502, 429, 502, 204]
  expect(await send()).toBe('later')
  expect(answers).toEqual([204])
})

test('返事が無い時は、届いているかもしれないので、続けては送らない', async () => {
  for (const status of [0, 504]) {
    answers = [status, 204]
    expect(await send()).toBe('later')
    expect(answers).toEqual([204])
  }
})

test('届かないと分かっている時は、1度でやめる。招待が取り消されていたら忘れる', async () => {
  store.set('pon-family', '1')
  for (const status of [400, 413, 503]) {
    answers = [status, 204]
    expect(await send()).toBe('never')
    expect(answers).toEqual([204])
  }
  expect(isMember()).toBe(true)
  answers = [401, 204]
  expect(await send()).toBe('never')
  expect(isMember()).toBe(false)
})

test('保存を読めない端末は、招待されていないことにする', () => {
  vi.stubGlobal('localStorage', undefined)
  expect(isMember()).toBe(false)
})
