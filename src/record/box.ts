// 遊んだ記録を端末にためて、受け口に送る。「おくる」を選んだ端末だけが、この箱を持つ
import { dayOf } from '../game/homework'
import { isDay, isDevice, isErrorName, MOST_ERRORS, MOST_PLAYS, type Day, type Play } from './plays'

const STORAGE_KEY = 'pon-plays'
const MOST_DAYS = 14

type Box = { device: string; days: readonly Day[] }

function load(): Box | null {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (typeof stored !== 'object' || stored === null) return null
    const device: unknown = Reflect.get(stored, 'device')
    const days: unknown = Reflect.get(stored, 'days')
    // 前の版で書いた形が違っていたら、その日だけ捨てる
    return isDevice(device) ? { device, days: Array.isArray(days) ? days.filter(isDay) : [] } : null
  } catch {
    return null
  }
}

function save(box: Box) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(box))
  } catch {
    // ためられなくても、遊びは続ける
  }
}

export const isSending = () => load() !== null

export function startSending() {
  if (!isSending()) save({ device: crypto.randomUUID(), days: [] })
}

const request = (method: 'POST' | 'DELETE', body: unknown) =>
  // keepalive: 画面を閉じた後も、送り終わるまで続ける
  fetch('/api/plays', {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    keepalive: true,
  }).then(
    ({ ok }) => ok,
    () => false,
  )

/** 送ると消すを、頼まれた順に1つずつ行う。同時に動くと、消した後に、送りかけの記録が届く */
let last: Promise<unknown> = Promise.resolve()
function inOrder<T>(act: () => Promise<T>): Promise<T> {
  const mine = last.then(act)
  last = mine.catch(() => {})
  return mine
}

/** 送った記録も、端末の番号も消す。電波が無くて消せなければ false で、何も変えない */
export const stopSending = () => inOrder(stop)
async function stop(): Promise<boolean> {
  const box = load()
  if (!box) return true
  if (!(await request('DELETE', { device: box.device }))) return false
  localStorage.removeItem(STORAGE_KEY)
  return true
}

/** 今日の記録を変える */
function change(update: (day: Day) => Day) {
  const box = load()
  if (!box) return
  const today = dayOf(new Date())
  const found = box.days.find(({ day }) => day === today)
  const day: Day = {
    ...(found ?? { device: box.device, day: today, plays: [], errors: [] }),
    version: __VERSION__,
    screen: { width: Math.round(innerWidth), height: Math.round(innerHeight) },
  }
  save({ ...box, days: [...box.days.filter((other) => other !== found), update(day)].slice(-MOST_DAYS) })
}

export function putPlay(play: Play, again: boolean) {
  change((day) => {
    const plays = again ? day.plays.slice(0, -1) : day.plays
    return { ...day, plays: [...plays, play].slice(-MOST_PLAYS) }
  })
}

/** エラーの文には何が入るか分からないので、種類と場所だけ残す */
export function putError(error: unknown, line: number, column: number) {
  const name = `${error instanceof Error ? error.name : 'Error'} ${line}:${column}`
  if (!isErrorName(name)) return
  change((day) => ({ ...day, errors: [...new Set([...day.errors, name])].slice(0, MOST_ERRORS) }))
}

/** たまっている日を送る。今日の分は、まだ増えるので残しておく */
export const send = () => inOrder(sendDays)
async function sendDays() {
  const today = dayOf(new Date())
  for (const day of load()?.days ?? []) {
    // ほかのタブで「やめる」を押したかもしれない
    if (load()?.device !== day.device) return
    if (!(await request('POST', day)) || day.day === today) continue
    const box = load()
    if (box) save({ ...box, days: box.days.filter((other) => other.day !== day.day) })
  }
}
