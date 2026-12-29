// ログの形。送る側（ポン）と受ける側（worker/）が、同じ物を使う。
// 受け口は誰でも叩けて、集めたログは AI も読む。だから、決めた形と決めた言葉のほかは、文を1つも通さない
import type { Button, GameNote, Phase } from '../game/game'
import { THING_NAMES } from '../game/lines'
import { SKILL_IDS } from '../lessons'

export type Note =
  | GameNote
  /** 開いた、または「送る」を選んだ。この後の物は、次の start までこの版 */
  | { what: 'start'; version: string; width: number; height: number }
  | { what: 'hide' }
  | { what: 'show' }
  /** エラーの種類と場所。文は送らない */
  | { what: 'error'; name: string }

/** n は端末ごとの通し番号、at は端末の時計（ミリ秒） */
export type Line = Note & { n: number; at: number }
export type Batch = { device: string; lines: readonly Line[] }

/** Date にできる、いちばん後の時刻。これより大きい1行があると、読む時に全部が止まる */
export const LATEST = 8_640_000_000_000_000

/** ブラウザは、画面を閉じる時に 64KB までしか送れない */
export const MOST_BYTES = 64_000
export const MOST_LINES = 350

const PHASES: Readonly<Record<Phase, true>> = {
  egg: true,
  opening: true,
  writing: true,
  asking: true,
  waiting: true,
  lost: true,
  choosing: true,
  teaching: true,
  rewriting: true,
  praise: true,
  snack: true,
  growing: true,
  ready: true,
  goodbye: true,
}
const BUTTONS: Readonly<Record<Button, true>> = {
  hold: true,
  approve: true,
  hurry: true,
  reread: true,
  listen: true,
  poke: true,
  flower: true,
  smallFlower: true,
  snack: true,
  newEgg: true,
  fight: true,
  goodbye: true,
  close: true,
  startOver: true,
  unclear: true,
}
const SKILLS = new Set(Object.values(SKILL_IDS).flat())
const DEVICE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const VERSION = /^[0-9a-f]{7}$|^dev$/
/** ログは AI も読むので、名前に文を隠せないように、ブラウザが使う名前だけを通す */
const ERROR_NAMES = new Set([
  'Error',
  'TypeError',
  'RangeError',
  'ReferenceError',
  'SyntaxError',
  'AbortError',
  'InvalidStateError',
  'NotAllowedError',
  'NotFoundError',
  'QuotaExceededError',
  'SecurityError',
])
const isError = (value: string) => {
  const [, name, place] = /^(\w+) (.+)$/.exec(value) ?? []
  return ERROR_NAMES.has(name ?? '') && /^\d{1,7}:\d{1,7}$/.test(place ?? '')
}
/** 知らない名前は、ただの Error にする */
export const errorName = (error: unknown) =>
  error instanceof Error && ERROR_NAMES.has(error.name) ? error.name : 'Error'

type Check = (value: unknown) => boolean
const text =
  (known: (value: string) => boolean): Check =>
  (value) =>
    typeof value === 'string' && known(value)
const count =
  (most: number, least = 0): Check =>
  (value) =>
    typeof value === 'number' && Number.isInteger(value) && value >= least && value <= most
const yesNo: Check = (value) => typeof value === 'boolean'

/** ログの種類ごとに、付いてくる物の確かめ方。種類を足して、ここに書き忘れると型が合わない */
const CHECKS: { [W in Note['what']]: Record<Exclude<keyof Extract<Note, { what: W }>, 'what'>, Check> } = {
  start: { version: text((value) => VERSION.test(value)), width: count(10_000), height: count(10_000) },
  hide: {},
  show: {},
  error: { name: text(isError) },
  question: {
    course: text((value) => Object.hasOwn(SKILL_IDS, value)),
    skill: text((value) => SKILLS.has(value)),
    thing: text((value) => THING_NAMES.some((name) => name === value)),
    seed: count(2 ** 31 - 1),
    print: count(2 ** 32 - 1),
    right: yesNo,
  },
  phase: { phase: text((value) => Object.hasOwn(PHASES, value)) },
  circle: { line: count(20), right: yesNo },
  choose: { choice: count(20), right: yesNo },
  teach: { joke: count(20, -1) },
  press: { button: text((value) => Object.hasOwn(BUTTONS, value)) },
}
const isWhat = (value: unknown): value is Note['what'] => typeof value === 'string' && Object.hasOwn(CHECKS, value)

type Fields = Record<string, unknown>
/** 名前が過不足なく合っていて、中身も全部正しいか */
const fits = (value: unknown, checks: Readonly<Record<string, Check>>): value is Fields => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const fields = Object.entries(value)
  return (
    fields.length === Object.keys(checks).length &&
    fields.every(([name, field]) => Object.hasOwn(checks, name) && checks[name]?.(field))
  )
}

export const isDevice = (value: unknown): value is string => text((id) => DEVICE.test(id))(value)

export function isLine(value: unknown): value is Line {
  const what: unknown = typeof value === 'object' && value !== null ? Reflect.get(value, 'what') : null
  if (!isWhat(what)) return false
  const every = { what: isWhat, n: count(Number.MAX_SAFE_INTEGER, 1), at: count(LATEST) }
  return fits(value, { ...CHECKS[what], ...every })
}

export const isBatch = (value: unknown): value is Batch =>
  fits(value, {
    device: isDevice,
    lines: (lines) => Array.isArray(lines) && lines.length > 0 && lines.length <= MOST_LINES && lines.every(isLine),
  })
