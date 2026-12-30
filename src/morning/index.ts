// 朝7時のお知らせ。受け口に預けるのは、宛先と遊んだ日だけ。文は端末の中に置き、合図が来たら public/morning.js が読む
import { boastOf } from '../game/boast'
import type { Game } from '../game/game'
import type { FormId } from '../game/growth'
import { dayOf } from '../game/homework'
import type { SaveData } from '../game/save'
import type { CourseId } from '../lessons/types'
import { newQueue, request } from '../record/box'

/** 最後に預けた「宛先 日」。まだ預けていなければ空。許しを1度も聞いていない端末には無い */
const STORAGE_KEY = 'pon-morning'
/** 「やめる」を選んだ印。消すだけだと、次に開いた時に、また始める */
const STOPPED = 'off'
/** 通知の仕組みが Google の物でない印。受け口は、そこへは送らない */
const ELSEWHERE = 'elsewhere'
const PLACE = 'https://fcm.googleapis.com/'
/** 文を置く所。public/morning.js と同じ名前 */
const SHELF = 'pon-morning'
const pageOf = (day: string) => `/morning/${day}`
const DAY_MS = 86_400_000

export type MorningState = 'on' | 'off' | 'blocked' | 'unable'

function told(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function morningState(): MorningState {
  if (!('PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator)) return 'unable'
  if (told() === ELSEWHERE) return 'unable'
  if (Notification.permission === 'denied') return 'blocked'
  return Notification.permission === 'granted' && told() !== STOPPED ? 'on' : 'off'
}

/** 初めから出す形なので、遊び終わった時にこちらから許しを聞く。何度も聞くと Chrome に止められるので、1度だけ */
export const shouldAsk = () => morningState() === 'off' && told() === null

const inOrder = newQueue()
/** 文を書くのは別の列。預ける方が電波の弱い所で止まっても、文は新しくなる */
const inWriting = newQueue()

async function subscribe(): Promise<PushSubscription> {
  const key = await fetch('/api/morning')
  if (!key.ok) throw new Error(`鍵が届かない ${key.status}`)
  const { pushManager } = await navigator.serviceWorker.ready
  // 前の鍵で作った宛先が残っていると、新しい鍵では作れない
  await (await pushManager.getSubscription())?.unsubscribe()
  const made = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: await key.text() })
  if (made.endpoint.startsWith(PLACE)) return made
  await made.unsubscribe()
  localStorage.setItem(STORAGE_KEY, ELSEWHERE)
  throw new Error('通知の仕組みが Google の物でない')
}

/** 遊んだ日を預けて、次の朝の1通を頼む。届かなければ、次に呼ばれた時にもう一度預ける */
async function book(day: string | undefined) {
  if (!day || morningState() !== 'on') return
  const { pushManager } = await navigator.serviceWorker.ready
  const { endpoint } = (await pushManager.getSubscription()) ?? (await subscribe())
  const now = `${endpoint} ${day}`
  if (now === told()) return
  const status = await request('/api/morning', 'POST', { endpoint, day })
  // 400 は、何度送っても通らない
  if (status === 204 || status === 400) localStorage.setItem(STORAGE_KEY, now)
}

/** お知らせを始める。許しが出なければ false。すぐに見本を1つ出し、届いた時の形を見せる */
export const turnOn = (day: string | undefined) =>
  inOrder(async () => {
    localStorage.setItem(STORAGE_KEY, '')
    if ((await Notification.requestPermission()) !== 'granted') return false
    await subscribe()
    const registration = await navigator.serviceWorker.ready
    await registration.showNotification('あさ 7じに、ここに とどくよ！', {
      body: 'ポンに おしえた つぎの 日の あさ、じまんの たねを おくります。',
      icon: 'icon.png',
      lang: 'ja',
      tag: 'pon-morning',
    })
    await book(day)
    return true
  })

/** お知らせをやめ、預けた宛先も消す。電波が無くて消せなければ false で、何も変えない */
export const turnOff = () =>
  inOrder(async () => {
    const subscription = await (await navigator.serviceWorker.ready).pushManager.getSubscription()
    if (subscription) {
      const { endpoint } = subscription
      if ((await request('/api/morning', 'DELETE', { endpoint })) !== 204) return false
      await subscription.unsubscribe()
    }
    localStorage.setItem(STORAGE_KEY, STOPPED)
    return true
  })

/** 前と比べて、姿が変わったポン。たまごに戻った時は数えない */
function changed(before: SaveData, after: SaveData): FormId | null {
  const ids = Object.keys(after.courses) as CourseId[]
  for (const id of ids) {
    const { form } = after.courses[id]
    if (form !== 'egg' && form !== before.courses[id].form) return form
  }
  return null
}

/** きょうのじまんを書いておく。きのうの分は、7時より前に遊んだ時のために残す */
async function write(save: SaveData, met: FormId | null) {
  const now = Date.now()
  const day = dayOf(new Date(now))
  const today = pageOf(day)
  const shelf = await caches.open(SHELF)
  const kept: { met?: FormId | null } | undefined = await (await shelf.match(today))?.json()
  const latest = met ?? kept?.met ?? null
  // 最初の1問より前に生まれることがある。その時は文が無いので、姿だけ残す
  const boast = save.log?.date === day ? boastOf(save, latest) : null
  await shelf.put(today, Response.json({ ...boast, met: latest }))
  const keep = [today, pageOf(dayOf(new Date(now - DAY_MS)))]
  for (const page of await shelf.keys()) if (!keep.includes(new URL(page.url).pathname)) await shelf.delete(page)
}

/** お知らせで転んでも、遊びは止めない */
const quietly = (doing: Promise<unknown>) => void doing.catch(() => {})

export function keepMorning(game: Game) {
  let { save } = game.getState()
  const bookNow = () => quietly(inOrder(() => book(save.log?.date)))
  game.subscribe(() => {
    const before = save
    save = game.getState().save
    const met = save === before ? null : changed(before, save)
    if (met || save.log !== before.log) {
      const now = save
      quietly(inWriting(() => write(now, met)))
      bookNow()
    }
  })
  document.addEventListener('visibilitychange', bookNow)
  window.addEventListener('online', bookNow)
  bookNow()
}
