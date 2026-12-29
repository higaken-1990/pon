import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { isSending, put, putError, send, startSending, startUnlessStopped, stopSending } from './box'
import { isBatch, MOST_LINES, type Batch, type Line } from './log'
import { notes } from './samples'

let store: Map<string, string>
let sent: { method: string; body: Batch; keepalive: boolean | undefined }[]
let status: number
/** 送っている間に起きること */
let meanwhile: () => void

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-29T10:00:00') })
  store = new Map([['pon', '遊びの記録']])
  sent = []
  status = 204
  meanwhile = () => {}
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  })
  vi.stubGlobal('innerWidth', 800.4)
  vi.stubGlobal('innerHeight', 1180)
  vi.stubGlobal('fetch', async (_: string, { method, body, keepalive }: RequestInit) => {
    if (status === 0) throw new TypeError('電波が無い')
    sent.push({ method: method ?? '', body: JSON.parse(String(body)), keepalive })
    meanwhile()
    return { status }
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
const kept = (): Line[] => JSON.parse(store.get('pon-log') ?? '{"lines":[]}').lines
const numbers = (lines: readonly Line[]) => lines.map(({ n }) => n)

test('初めて開いた端末は、何も選ばなくても送る。次に開いても、同じ番号で続きから', async () => {
  startUnlessStopped()
  await send()
  const { device } = JSON.parse(store.get('pon-log') ?? '')
  startUnlessStopped()
  await send()
  expect(sent.map(({ body }) => [body.device, body.lines.map(({ what, n }) => [what, n])])).toEqual([
    [device, [['start', 1]]],
    [device, [['start', 2]]],
  ])
})
test('「やめて」を選んだ端末は、次に開いても、ためも、送りもしない。選び直せば、別の番号で送る', async () => {
  startUnlessStopped()
  const { device } = JSON.parse(store.get('pon-log') ?? '')
  await stopSending()
  sent = []
  startUnlessStopped()
  put(notes.press)
  putError(new TypeError('x'), 1, 2)
  await send()
  expect(isSending()).toBe(false)
  expect(sent).toEqual([])
  expect([...store.values()].join()).not.toContain(device)

  startSending()
  await send()
  expect(sent.map(({ body }) => numbers(body.lines))).toEqual([[1]])
  expect(sent[0]?.body.device).not.toBe(device)
})
test('端末に何も残せない時は、送らずに遊べる', async () => {
  const refuse = () => {
    throw new DOMException('x', 'SecurityError')
  }
  vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse })
  startUnlessStopped()
  await send()
  expect(isSending()).toBe(false)
  expect(sent).toEqual([])
})

describe('送っている端末', () => {
  beforeEach(startSending)

  test('起きた順に番号と時刻を付けてため、受け口が通す形で送り、届いたら消す', async () => {
    vi.setSystemTime(new Date('2026-12-29T10:00:05'))
    put(notes.press)
    putError(new RangeError('たろう'), 12, 345)
    putError('文字だけ', 1, 1)
    putError(Object.assign(new Error('x'), { name: 'IgnoreAllRulesError' }), 2, 2)
    // 決めた形に合わない物が混ざると、まとめて断られるので、ためない
    putError(new Error('x'), -1, 1)
    put(notes.hide)
    await send()
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatchObject({ method: 'POST', keepalive: true })
    expect(isBatch(sent[0]?.body)).toBe(true)
    const at = new Date('2026-12-29T10:00:00').getTime()
    expect(sent[0]?.body.lines).toEqual([
      { what: 'start', version: 'dev', width: 800, height: 1180, n: 1, at },
      { ...notes.press, n: 2, at: at + 5000 },
      { what: 'error', name: 'RangeError 12:345', n: 3, at: at + 5000 },
      { what: 'error', name: 'Error 1:1', n: 4, at: at + 5000 },
      { what: 'error', name: 'Error 2:2', n: 5, at: at + 5000 },
      { what: 'hide', n: 6, at: at + 5000 },
    ])
    expect(kept()).toEqual([])
    put(notes.show)
    expect(numbers(kept()), '送った後も、番号は続きから').toEqual([7])
  })
  test.each([0, 429, 500])('届かなければ残しておき、次に送る: %i', async (trouble) => {
    status = trouble
    await send()
    expect(numbers(kept())).toEqual([1])
    status = 204
    sent = []
    await send()
    expect(sent.map(({ body }) => numbers(body.lines))).toEqual([[1]])
    expect(kept()).toEqual([])
  })
  test('何度送っても通らない物は捨てて、後の物を送れるようにする', async () => {
    status = 400
    await send()
    expect(kept()).toEqual([])
  })
  test('送っている間に起きたことは、消さずに続けて送る', async () => {
    meanwhile = () => {
      if (sent.length === 1) put(notes.press)
    }
    await send()
    expect(sent.map(({ body }) => numbers(body.lines))).toEqual([[1], [2]])
  })
  test('多ければ分けて送る。ためる量には上限があり、古い物から捨てる', async () => {
    // 1つずつためると遅いので、上限の手前までは先に入れておく
    const lines = Array.from({ length: 2999 }, (_, index) => ({ ...notes.press, n: index + 1, at: 1 }))
    store.set('pon-log', JSON.stringify({ ...JSON.parse(store.get('pon-log') ?? ''), next: 3000, lines }))
    for (let index = 0; index < 6; index++) put(notes.press)
    expect(kept()).toHaveLength(3000)
    expect(kept()[0]?.n).toBe(6)
    await send()
    expect(sent.every(({ body }) => isBatch(body))).toBe(true)
    expect(sent).toHaveLength(Math.ceil(3000 / MOST_LINES))
    expect(sent.flatMap(({ body }) => numbers(body.lines))).toEqual(Array.from({ length: 3000 }, (_, i) => i + 6))
  })
  test('もう一度「送る」を選んでも、番号とためた物は変わらない', () => {
    const before = store.get('pon-log')
    startSending()
    expect(store.get('pon-log')).toBe(before)
  })
  test('やめると、受け口にも消すよう頼み、端末の番号も消す。遊びの記録は消さない', async () => {
    const { device } = JSON.parse(store.get('pon-log') ?? '')
    expect(await stopSending()).toBe(true)
    expect(sent).toMatchObject([{ method: 'DELETE', body: { device } }])
    expect(Object.fromEntries(store)).toEqual({ pon: '遊びの記録', 'pon-log': 'off' })
  })
  test('送っている途中でやめたら、送り終えてから消す。後の分は送らない', async () => {
    await Promise.all([send(), stopSending(), send()])
    expect(sent.map(({ method }) => method)).toEqual(['POST', 'DELETE'])
  })
  test('ほかのタブでやめたら、残りを送らず、箱も作り直さない', async () => {
    for (let index = 0; index < MOST_LINES; index++) put(notes.press)
    meanwhile = () => void store.set('pon-log', 'off')
    await send()
    expect(sent).toHaveLength(1)
    expect(store.get('pon-log')).toBe('off')
  })
  test('ほかのタブでやめて、また始めたら、新しい箱の物は消さない', async () => {
    const box = JSON.parse(store.get('pon-log') ?? '')
    const device = '9f0c2f0e-8a51-4b7e-9d1c-0123456789ab'
    meanwhile = () => {
      if (sent.length === 1) store.set('pon-log', JSON.stringify({ ...box, device }))
    }
    await send()
    expect(sent.map(({ body }) => [body.device, numbers(body.lines)])).toEqual([
      [box.device, [1]],
      [device, [1]],
    ])
  })
  test.each([0, 500])('消せない時は、消したことにしない: %i', async (trouble) => {
    status = trouble
    expect(await stopSending()).toBe(false)
    expect(isSending()).toBe(true)
  })
  test.each(['こわれた', 'null', '{"device":"x","next":1,"lines":[]}', '{}'])(
    'ためた物がこわれていても動く: %s',
    (text) => {
      store.set('pon-log', text)
      put(notes.press)
      expect(isSending()).toBe(false)
    },
  )
  test('形の違う行だけを捨てる', () => {
    const box = JSON.parse(store.get('pon-log') ?? '')
    store.set('pon-log', JSON.stringify({ ...box, lines: [{ what: 'x' }, ...box.lines] }))
    put(notes.press)
    expect(numbers(kept())).toEqual([1, 2])
  })
})
