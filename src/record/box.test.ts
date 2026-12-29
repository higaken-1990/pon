import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { isSending, putError, putPlay, send, startSending, stopSending } from './box'
import { isDay, MOST_ERRORS, MOST_PLAYS, type Day } from './plays'
import { play } from './samples'

let store: Map<string, string>
let sent: { method: string; body: Day; keepalive: boolean | undefined }[]
let online: boolean

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-29T10:00:00') })
  store = new Map([['pon', '遊びの記録']])
  sent = []
  online = true
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  })
  vi.stubGlobal('innerWidth', 800.4)
  vi.stubGlobal('innerHeight', 1180)
  vi.stubGlobal('fetch', async (_: string, { method, body, keepalive }: RequestInit) => {
    if (!online) throw new TypeError('電波が無い')
    sent.push({ method: method ?? '', body: JSON.parse(String(body)), keepalive })
    return { ok: true }
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
const days = (): Day[] => JSON.parse(store.get('pon-plays') ?? '{"days":[]}').days

test('「おくる」を選ぶまでは、ためも、送りもしない', async () => {
  putPlay(play, false)
  putError(new TypeError('x'), 1, 2)
  await send()
  expect(isSending()).toBe(false)
  expect([...store.keys()]).toEqual(['pon'])
  expect(sent).toEqual([])
})

describe('「おくる」を選んだ端末', () => {
  beforeEach(startSending)

  test('受け口が通す形で送る。画面を閉じた後も送り終える', async () => {
    putPlay(play, false)
    putError(new RangeError('たろう'), 12, 345)
    putError('文字だけ', 1, 1)
    // 決めた形に合わない名前は、その日の記録ごと断られるので、ためない
    putError(Object.assign(new Error('x'), { name: 'たろう' }), 1, 1)
    await send()
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatchObject({ method: 'POST', keepalive: true })
    expect(isDay(sent[0]?.body)).toBe(true)
    expect(sent[0]?.body).toMatchObject({
      day: '2026-12-29',
      screen: { width: 800, height: 1180 },
      plays: [play],
      errors: ['RangeError 12:345', 'Error 1:1'],
    })
  })
  test('同じ問題の続きは、前の物と入れ替える', () => {
    putPlay(play, false)
    putPlay({ ...play, end: 'asking' }, false)
    putPlay({ ...play, end: 'ready' }, true)
    expect(days()[0]?.plays.map(({ end }) => end)).toEqual(['ready', 'ready'])
  })
  test('同じエラーは1つにまとめる', () => {
    putError(new TypeError('a'), 1, 2)
    putError(new TypeError('b'), 1, 2)
    expect(days()[0]?.errors).toEqual(['TypeError 1:2'])
  })
  test('電波が無ければ残しておき、次に送る。送れた前の日の分は消し、今日の分は残す', async () => {
    putPlay(play, false)
    online = false
    await send()
    vi.setSystemTime(new Date('2026-12-30T10:00:00'))
    putPlay(play, false)
    await send()
    expect(days().map(({ day }) => day)).toEqual(['2026-12-29', '2026-12-30'])
    online = true
    await send()
    expect(sent.map(({ body }) => body.day)).toEqual(['2026-12-29', '2026-12-30'])
    expect(days().map(({ day }) => day)).toEqual(['2026-12-30'])
  })
  test('ためる量に上限がある', () => {
    for (let index = 0; index < 20; index++) {
      vi.setSystemTime(new Date(2027, 0, 1 + index, 10))
      putPlay(play, false)
    }
    expect(days()).toHaveLength(14)
    expect(days().at(-1)?.day).toBe('2027-01-20')
    for (let index = 0; index < MOST_PLAYS + 5; index++) putPlay(play, false)
    expect(days().at(-1)?.plays).toHaveLength(MOST_PLAYS)
    for (let index = 0; index < MOST_ERRORS + 5; index++) putError(new Error('x'), index, 1)
    expect(days().at(-1)?.errors).toHaveLength(MOST_ERRORS)
  })
  test('もう一度「おくる」を選んでも、番号とためた物は変わらない', () => {
    putPlay(play, false)
    const before = store.get('pon-plays')
    startSending()
    expect(store.get('pon-plays')).toBe(before)
  })
  test('やめると、受け口にも消すよう頼み、端末の番号も消す。遊びの記録は消さない', async () => {
    const { device } = JSON.parse(store.get('pon-plays') ?? '')
    expect(await stopSending()).toBe(true)
    expect(sent).toMatchObject([{ method: 'DELETE', body: { device } }])
    expect([...store.keys()]).toEqual(['pon'])
  })
  test('送っている途中でやめたら、送り終えてから消す。後の分は送らない', async () => {
    putPlay(play, false)
    const sending = send()
    const stopping = stopSending()
    const later = send()
    await Promise.all([sending, stopping, later])
    expect(sent.map(({ method }) => method)).toEqual(['POST', 'DELETE'])
  })
  test('ほかのタブでやめたら、残りの日を送らない', async () => {
    putPlay(play, false)
    vi.setSystemTime(new Date('2026-12-30T10:00:00'))
    putPlay(play, false)
    vi.stubGlobal('fetch', async (_: string, { method, body }: RequestInit) => {
      sent.push({ method: method ?? '', body: JSON.parse(String(body)), keepalive: true })
      store.delete('pon-plays')
      return { ok: true }
    })
    await send()
    expect(sent).toHaveLength(1)
    expect(store.has('pon-plays')).toBe(false)
  })
  test('電波が無くて消せない時は、消したことにしない', async () => {
    online = false
    expect(await stopSending()).toBe(false)
    expect(isSending()).toBe(true)
  })
  test.each(['こわれた', 'null', '{"device":"x","days":[]}'])('ためた物がこわれていても動く: %s', (text) => {
    store.set('pon-plays', text)
    putPlay(play, false)
    expect(isSending()).toBe(false)
  })
  test('形の違う日だけを捨てる', () => {
    putPlay(play, false)
    const box = JSON.parse(store.get('pon-plays') ?? '')
    store.set('pon-plays', JSON.stringify({ ...box, days: [{ day: 'x' }, ...box.days] }))
    putPlay(play, false)
    expect(days().map(({ plays }) => plays.length)).toEqual([2])
  })
})
