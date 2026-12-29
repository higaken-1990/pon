// 遊んだ記録の形。送る側（ポン）と受ける側（worker/）が、同じ物を使う。
// 受け口は誰でも叩けて、集めた記録は AI も読む。だから、決めた形と決めた言葉のほかは、文を1つも通さない
import { SKILL_IDS } from '../lessons'
import type { CourseId } from '../lessons/types'

export const PHASES = [
  'opening',
  'writing',
  'asking',
  'waiting',
  'lost',
  'choosing',
  'teaching',
  'rewriting',
  'praise',
  'snack',
  'growing',
  'ready',
  'goodbye',
] as const
export type PhaseName = (typeof PHASES)[number]

/** 1問の遊び方 */
export type Play = {
  course: CourseId
  skill: string
  /** 場面ごとの秒数。置いたままの時間も入るので、上限がある */
  seconds: Partial<Record<PhaseName, number>>
  /** ちがう所を囲んだ、ちがう答え・わけを選んだ回数 */
  misses: { circle: number; answer: number; reason: number }
  /** まって・はやく・ゆっくり読む を使ったか */
  used: { hold: boolean; fast: boolean; reread: boolean }
  /** 子どもが自分で決めたか。false は見ていただけ */
  byChild: boolean
  /** 最後にいた場面。ready なら終わりまで遊んだ */
  end: PhaseName
}

/** 1つの端末の1日。同じ日の物は、後から来た方に入れ替わる */
export type Day = {
  device: string
  day: string
  version: string
  screen: { width: number; height: number }
  plays: readonly Play[]
  /** 起きたエラーの種類と場所。文は送らない */
  errors: readonly string[]
}

export const LONGEST_SECONDS = 600
export const MOST_PLAYS = 150
export const MOST_ERRORS = 20
/** ブラウザは、画面を閉じる時に 64KB までしか送れない */
export const MOST_BYTES = 64_000

const DEVICE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const DAY = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const VERSION = /^[0-9a-f]{7}$|^dev$/
const ERROR = /^[A-Za-z]{0,30}Error \d{1,7}:\d{1,7}$/

export const isDevice = (value: unknown): value is string => typeof value === 'string' && DEVICE.test(value)
export const isErrorName = (value: string) => ERROR.test(value)

type Fields = Record<string, unknown>
const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
/** 名前が過不足なく合っているか */
const has = (value: unknown, names: readonly string[]): value is Fields =>
  isFields(value) && Object.keys(value).length === names.length && names.every((name) => name in value)
const isCount = (value: unknown, most: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= most
const isPhase = (value: unknown) => PHASES.some((phase) => phase === value)
const isListOf = (value: unknown, most: number, check: (item: unknown) => boolean) =>
  Array.isArray(value) && value.length <= most && value.every(check)

function isPlay(value: unknown): value is Play {
  if (!has(value, ['course', 'skill', 'seconds', 'misses', 'used', 'byChild', 'end'])) return false
  const { course, skill, seconds, misses, used, byChild, end } = value
  return (
    Object.entries(SKILL_IDS).some(([id, skills]) => id === course && skills.some((known) => known === skill)) &&
    isFields(seconds) &&
    Object.entries(seconds).every(([phase, spent]) => isPhase(phase) && isCount(spent, LONGEST_SECONDS)) &&
    has(misses, ['circle', 'answer', 'reason']) &&
    Object.values(misses).every((times) => isCount(times, 99)) &&
    has(used, ['hold', 'fast', 'reread']) &&
    Object.values(used).every((yes) => typeof yes === 'boolean') &&
    typeof byChild === 'boolean' &&
    isPhase(end)
  )
}

export function isDay(value: unknown): value is Day {
  if (!has(value, ['device', 'day', 'version', 'screen', 'plays', 'errors'])) return false
  const { device, day, version, screen, plays, errors } = value
  return (
    isDevice(device) &&
    typeof day === 'string' &&
    DAY.test(day) &&
    typeof version === 'string' &&
    VERSION.test(version) &&
    has(screen, ['width', 'height']) &&
    Object.values(screen).every((length) => isCount(length, 10_000)) &&
    isListOf(plays, MOST_PLAYS, isPlay) &&
    isListOf(errors, MOST_ERRORS, (error) => typeof error === 'string' && isErrorName(error))
  )
}
