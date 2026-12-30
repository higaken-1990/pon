import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Game } from '../game/game'
import { newProgress, type CourseProgress } from '../game/growth'
import { newSaveData, type SaveData } from '../game/save'
import { keepMorning, morningState, shouldAsk, turnOff, turnOn } from './index'

const TODAY = '2026-12-29'
const PLACE = 'https://fcm.googleapis.com'
const [NEW, CHANGED] = [`${PLACE}/new`, `${PLACE}/changed`]
let store: Map<string, string>
let shelf: Map<string, Record<string, unknown>>
let sent: { method: string; endpoint: string; day?: string }[]
let status: number
let permission: NotificationPermission
/** 許しを聞かれた時の、おうちの人の答え */
let reply: NotificationPermission
let asked: number
let endpoint: string | null
/** 端末の通知の仕組みが作る宛先 */
let makes: string

beforeEach(() => {
  store = new Map()
  shelf = new Map()
  sent = []
  status = 204
  permission = 'granted'
  reply = 'granted'
  asked = 0
  endpoint = null
  makes = NEW
  vi.useFakeTimers({ now: new Date(`${TODAY}T10:00:00`), toFake: ['Date'] })
  const notification = {
    get permission() {
      return permission
    },
    requestPermission: async () => {
      asked++
      return (permission = reply)
    },
  }
  const subscription = () =>
    endpoint && {
      endpoint,
      unsubscribe: async () => {
        endpoint = null
      },
    }
  const pushManager = {
    getSubscription: async () => subscription(),
    subscribe: async () => {
      endpoint = makes
      return subscription()
    },
  }
  vi.stubGlobal('Notification', notification)
  vi.stubGlobal('window', Object.assign(new EventTarget(), { PushManager: {}, Notification: notification }))
  vi.stubGlobal('navigator', {
    serviceWorker: { ready: Promise.resolve({ pushManager, showNotification: async () => {} }) },
  })
  vi.stubGlobal('document', new EventTarget())
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  })
  vi.stubGlobal('caches', {
    open: async () => ({
      match: async (page: string) => (shelf.has(page) ? { json: async () => shelf.get(page) } : undefined),
      put: async (page: string, response: Response) => void shelf.set(page, await response.json()),
      keys: async () => [...shelf.keys()].map((page) => ({ url: `http://pon${page}` })),
      delete: async ({ url }: { url: string }) => shelf.delete(new URL(url).pathname),
    }),
  })
  vi.stubGlobal('fetch', async (_: string, init?: RequestInit) => {
    if (!init) return new Response('鍵')
    if (status === 0) throw new TypeError('電波が無い')
    sent.push({ method: init.method ?? '', ...JSON.parse(String(init.body)) })
    return { status }
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function start(save: SaveData = newSaveData()) {
  let state = save
  let tell = () => {}
  const game = {
    getState: () => ({ save: state }),
    subscribe: (listener: () => void) => {
      tell = listener
    },
  } as unknown as Game
  keepMorning(game)
  return (next: SaveData) => {
    state = next
    tell()
  }
}
const played = (count: number, course: Partial<CourseProgress> = {}): SaveData => ({
  ...newSaveData(),
  courses: { ...newSaveData().courses, '1': { ...newProgress(), helped: count, ...course } },
  log: { date: TODAY, startedAt: 0, playedMs: 0, entries: Array.from({ length: count }, () => ({ k: 'x', c: '1' })) },
})
const settle = () => new Promise((resolve) => setTimeout(resolve, 5))
const page = `/morning/${TODAY}`

test('許した端末は、何も選ばなくても預ける。同じ日は、何問教えても1度だけ', async () => {
  const go = start()
  await settle()
  go(played(1))
  await settle()
  expect(sent).toHaveLength(1)
  go(played(2))
  await settle()
  document.dispatchEvent(new Event('visibilitychange'))
  await settle()
  expect(sent).toEqual([{ method: 'POST', endpoint: NEW, day: TODAY }])
  expect(shelf.get(page)?.['title']).toBe('きのう、ポンに 2もん おしえた！')
})

test('預ける返事が来なくても、文は新しくなる', async () => {
  const go = start()
  let giveUp = () => {}
  vi.stubGlobal('fetch', () => new Promise((_, reject) => (giveUp = () => reject(new TypeError('切れた')))))
  go(played(1))
  await settle()
  go(played(2))
  await settle()
  expect(shelf.get(page)?.['title']).toBe('きのう、ポンに 2もん おしえた！')
  // 次のテストの列まで止めない
  for (let time = 0; time < 3; time++) {
    giveUp()
    await settle()
  }
})

test('届かなければ次に預け直す。断られたら、くり返さない', async () => {
  status = 0
  start(played(1))
  await settle()
  expect(sent).toEqual([])
  status = 400
  for (let time = 0; time < 2; time++) {
    window.dispatchEvent(new Event('online'))
    await settle()
  }
  expect(sent).toHaveLength(1)
})

test('宛先が変わったら、預け直す', async () => {
  start(played(1))
  await settle()
  endpoint = CHANGED
  document.dispatchEvent(new Event('visibilitychange'))
  await settle()
  expect(sent.map((each) => each.endpoint)).toEqual([NEW, CHANGED])
})

test('生まれた後に教えても、たまごに戻っても、その日に会ったポンを言う', async () => {
  const go = start()
  go({ ...played(0, { form: 'kado' }) })
  go(played(1, { form: 'kado' }))
  go(played(2, { form: 'egg' }))
  await settle()
  expect(shelf.get(page)?.['title']).toBe('きのう、ポンに 2もん おしえた！')
  expect(shelf.get(page)?.['body']).toContain('「かどまるポン」が うまれた！')
})

test('姿が変わらない日は、育ったと言わない', async () => {
  const same = { form: 'kado', known: ['tasu'] } as const
  start(played(1, same))(played(2, same))
  await settle()
  expect(shelf.get(page)?.['body']).not.toContain('かどまるポン')
})

test('まだ1問も教えていない日に会っても、きのう教えた数を、きょうの分にしない', async () => {
  const before = {
    ...played(3),
    log: { date: '2026-12-28', startedAt: 0, playedMs: 0, entries: [{ k: 'x', c: '1' }] },
  } as const
  start(before)({ ...before, courses: played(3, { form: 'kado' }).courses })
  await settle()
  expect(shelf.get(page)).toEqual({ met: 'kado' })
})

test('きのうの文は残し、その前の文は消す', async () => {
  for (const day of ['2026-12-27', '2026-12-28']) shelf.set(`/morning/${day}`, {})
  start()(played(1))
  await settle()
  expect([...shelf.keys()]).toEqual(['/morning/2026-12-28', page])
})

test('許しを聞くのは、1度だけ', async () => {
  permission = 'default'
  reply = 'default'
  expect(shouldAsk()).toBe(true)
  expect(await turnOn(TODAY)).toBe(false)
  expect([asked, morningState(), shouldAsk()]).toEqual([1, 'off', false])
  expect(sent).toEqual([])
})

test('やめたら、許しが残っていても始めない。消せなければ、やめたことにしない', async () => {
  start(played(1))
  await settle()
  status = 500
  expect(await turnOff()).toBe(false)
  expect([morningState(), endpoint]).toEqual(['on', NEW])
  status = 204
  expect(await turnOff()).toBe(true)
  expect([morningState(), shouldAsk(), endpoint]).toEqual(['off', false, null])
  sent = []
  start(played(1))
  await settle()
  expect(sent).toEqual([])
})

test('通知を止められた端末と、通知の無いブラウザを見分ける', () => {
  permission = 'denied'
  expect([morningState(), shouldAsk()]).toEqual(['blocked', false])
  vi.stubGlobal('window', { Notification: {} })
  permission = 'default'
  expect([morningState(), shouldAsk()]).toEqual(['unable', false])
})

test('Google の物でない通知の仕組みなら、宛先を残さず、出せないと言う', async () => {
  permission = 'default'
  makes = 'https://push.example.com/a'
  await expect(turnOn(TODAY)).rejects.toThrow()
  expect([morningState(), shouldAsk(), endpoint, sent]).toEqual(['unable', false, null, []])
})
