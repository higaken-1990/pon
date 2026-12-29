// 保存データ。公開中の版で遊んだ記録をそのまま読めて、書いた記録は前の版に戻しても読めること
import type { ColorName, CourseId, Digit, Figure, Line, Question, Rich, RichPart, ShapeName } from '../lessons/types'
import { FORM_IDS, isFormId, newProgress, type CourseProgress, type FormId } from './growth'

const STORAGE_KEY = 'pon'
/** 前の版の記録の控え。引き継ぎがうまくいかなかった時に、手で戻せるように1度だけ残す */
const BEFORE_REBUILD_KEY = 'pon-before-rebuild'

const COURSE_IDS: readonly CourseId[] = ['1', '3', 'k1', 'k3', 'e3']

/** 教科ごとに、教えることの id の一覧 */
export type SkillIds = Readonly<Record<CourseId, readonly string[]>>

/** 表紙で選んでいる教科。保存では添字の数 */
const SUBJECTS = ['sansu', 'kokugo', 'eigo'] as const
export type Subject = (typeof SUBJECTS)[number]

/** 紙に書く1問。新しい版が v に入れる。前の版は知らない名前を無視する */
export type SavedQuestion = {
  /** 問題に出た品物の名前 */
  thing: string
  story: string | readonly RichPart[]
  /** 教えたわけ */
  reason: string
  question: Question
}

/**
 * 宿題の紙の1問。名前は保存の形のまま（k: 種類、c: コース、r: 考えなおしたか、q: 問題）。
 * q は前の版の形（HTML の文字列を含む）。新しい版は中を読まず、落とさずに持ち回るだけにする
 */
export type HomeworkEntry = {
  readonly k: string
  readonly c: CourseId
  readonly r?: unknown
  readonly q?: unknown
  readonly v?: SavedQuestion
}

/** 最後に遊んだ日の記録 */
export type HomeworkLog = {
  readonly date: string
  readonly startedAt: number
  readonly playedMs: number
  readonly entries: readonly HomeworkEntry[]
}

export type SaveData = {
  readonly courses: Readonly<Record<CourseId, CourseProgress>>
  readonly subject: Subject
  readonly log?: HomeworkLog
}

const newCourses = (): Record<CourseId, CourseProgress> => ({
  '1': newProgress(),
  '3': newProgress(),
  k1: newProgress(),
  k3: newProgress(),
  e3: newProgress(),
})

export const newSaveData = (): SaveData => ({ courses: newCourses(), subject: 'sansu' })

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined

const list = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : [])

const count = (value: unknown) => (typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0)

/** 図鑑がまだ無かった版の記録は、助けた数に近い姿で引き継ぐ */
const CARRIED_OVER: readonly { from: number; form: FormId }[] = [
  { from: 2, form: 'megane' },
  { from: 8, form: 'tencho' },
  { from: 15, form: 'osama' },
  { from: 45, form: 'uchu' },
]

function readProgress(stored: unknown, skillIds: readonly string[]): CourseProgress {
  const fresh = newProgress()
  if (typeof stored !== 'object' || stored === null) return fresh
  const known = [...new Set(list(field(stored, 'known')))].filter(
    (id): id is string => typeof id === 'string' && skillIds.includes(id),
  )
  const met = field(stored, 'got')
  if (!met) {
    const saved = field(stored, 'saved')
    const helped = Number.isInteger(saved) ? count(saved) : known.length
    const reached = CARRIED_OVER.filter((step) => helped >= step.from).map((step) => step.form)
    return {
      ...fresh,
      known,
      helped,
      growth: helped,
      form: reached.at(-1) ?? 'chibi',
      met: ['chibi', ...reached],
    }
  }
  const storedForm = field(stored, 'form')
  const form = isFormId(storedForm) ? storedForm : fresh.form
  return {
    known,
    helped: count(field(stored, 'saved')),
    growth: count(field(stored, 'n')),
    earlyStops: count(field(stored, 'f')),
    pokes: count(field(stored, 'p')),
    form,
    met: FORM_IDS.filter((id) => id === 'chibi' || id === form || list(met).includes(id)),
  }
}

const isText = (value: unknown): value is string => typeof value === 'string'
/** 図の数。負や大きすぎる数は、描く時に止まる */
const isAmount = (value: unknown) => count(value) === value && count(value) <= 10_000
const isListOf = (value: unknown, check: (item: unknown) => boolean) => Array.isArray(value) && value.every(check)
const optional = (value: unknown, check: (item: unknown) => boolean) => value === undefined || check(value)
const hasTexts = (value: unknown, keys: readonly string[]) => keys.every((key) => isText(field(value, key)))
const hasAmounts = (value: unknown, keys: readonly string[]) => keys.every((key) => isAmount(field(value, key)))

const COLORS: Record<ColorName, true> = {
  red: true,
  blue: true,
  green: true,
  yellow: true,
  pink: true,
  black: true,
  white: true,
  orange: true,
  purple: true,
  brown: true,
}
const SHAPES: Record<ShapeName, true> = {
  stars: true,
  squares: true,
  circles: true,
  triangles: true,
  rectangles: true,
  hearts: true,
}
const isName = (names: object, value: unknown) => isText(value) && Object.hasOwn(names, value)

const PARTS: Record<Exclude<RichPart, string>['type'], (part: unknown) => boolean> = {
  fraction: (part) => hasAmounts(part, ['top', 'bottom']),
  label: (part) => hasTexts(part, ['text']),
  emoji: (part) => hasTexts(part, ['char']),
  letter: (part) => hasTexts(part, ['char']),
  swatch: (part) => isName(COLORS, field(part, 'color')),
  shape: (part) => isName(SHAPES, field(part, 'shape')),
}

/** type や form の名前で、調べ方を選ぶ */
const matches = (checks: Record<string, (value: unknown) => boolean>, name: unknown, value: unknown) =>
  isText(name) && Object.hasOwn(checks, name) && checks[name]?.(value) === true

const isPart = (part: unknown) => isText(part) || matches(PARTS, field(part, 'type'), part)
const isRich = (value: unknown): value is Rich => isText(value) || isListOf(value, isPart)

/** 矢印の印と段の並びは紙で使わないので、調べずに forPaper で落とす */
const isLine = (line: unknown): line is Line => isRich(field(line, 'text')) && hasTexts(line, ['voice'])

const FIGURES: Record<Figure['type'], (figure: unknown) => boolean> = {
  clock: (figure) => hasAmounts(figure, ['hour', 'minute']),
  graph: (figure) => hasAmounts(figure, ['unit']) && isListOf(field(figure, 'values'), isAmount),
  cake: (figure) => hasAmounts(figure, ['first', 'second', 'pieces']),
  balls: (figure) => hasAmounts(figure, ['radius', 'count']),
  triangle: (figure) => hasAmounts(figure, ['side', 'base']),
  dots: (figure) => isListOf(field(figure, 'groups'), isAmount) && typeof field(figure, 'compare') === 'boolean',
  tens: (figure) => hasAmounts(figure, ['tens', 'ones', 'added']),
  queue: (figure) => hasAmounts(figure, ['people']),
  ruler: (figure) => hasAmounts(figure, ['start', 'end']),
  passage: (figure) => hasTexts(figure, ['text']),
}

/** 紙の筆算は4けたの欄。それより大きい数は書けない */
const isOperand = (value: unknown) => isAmount(value) && count(value) <= 9999
const isDigit = (digit: unknown): digit is Digit =>
  hasAmounts(digit, ['digit', 'carry']) && count(field(digit, 'digit')) <= 9 && hasTexts(digit, ['voice'])
const isDigits = (value: unknown) =>
  Array.isArray(value) && value.length >= 1 && value.length <= 5 && value.every(isDigit)

const QUESTIONS: Record<Question['form'], (question: unknown) => boolean> = {
  column: (question) =>
    ['＋', '－', '×'].some((operator) => operator === field(question, 'operator')) &&
    ['a', 'b'].every((key) => isOperand(field(question, key))) &&
    hasAmounts(question, ['answer']) &&
    isDigits(field(question, 'good')) &&
    isDigits(field(question, 'pon')),
  thinking: (question) => {
    const good = list(field(question, 'good'))
    const pon = list(field(question, 'pon'))
    const wrongAt = field(question, 'wrongAt')
    return (
      ['rows', 'sentence', 'equation'].some((layout) => layout === field(question, 'layout')) &&
      isRich(field(question, 'story')) &&
      good.length === pon.length &&
      good.every(isLine) &&
      pon.every(isLine) &&
      isAmount(wrongAt) &&
      count(wrongAt) < good.length &&
      isListOf(field(question, 'choices'), isRich) &&
      hasTexts(question, ['hint', 'oops']) &&
      optional(field(question, 'reason'), isText) &&
      optional(field(question, 'figure'), (figure) => matches(FIGURES, field(figure, 'type'), figure)) &&
      optional(field(question, 'listening'), (heard) => hasTexts(heard, ['english', 'focus', 'word', 'opening']))
    )
  },
}

/** 紙に使わない、画面だけの項目を外す。記録には残さない */
export function forPaper(question: Question): Question {
  if (question.form === 'column') return question
  const { arrange: _arrange, chained: _chained, good, pon, ...rest } = question
  const bare = ({ text, voice }: Line): Line => ({ text, voice })
  return { ...rest, good: good.map(bare), pon: pon.map(bare) }
}

function isSavedQuestion(value: unknown): value is SavedQuestion {
  const question = field(value, 'question')
  return (
    hasTexts(value, ['thing', 'reason']) &&
    isRich(field(value, 'story')) &&
    matches(QUESTIONS, field(question, 'form'), question)
  )
}

/** こわれた問題が混ざると紙が作れないので、その1問だけ捨てる */
function isEntry(entry: unknown, skillIds: SkillIds): entry is HomeworkEntry {
  const kind = field(entry, 'k')
  const question = field(entry, 'q')
  return (
    COURSE_IDS.some((id) => skillIds[id].some((skill) => skill === kind)) &&
    COURSE_IDS.some((id) => id === field(entry, 'c')) &&
    (!question || (Array.isArray(field(question, 'good')) && Array.isArray(field(question, 'pon'))))
  )
}

/** v だけがこわれている時は、v を捨てて、教えた1問としては数える */
function withoutBrokenQuestion(entry: HomeworkEntry): HomeworkEntry {
  const { v, ...rest } = entry
  if (v === undefined) return entry
  return isSavedQuestion(v) ? { ...rest, v: { ...v, question: forPaper(v.question) } } : rest
}

function readLog(stored: unknown, skillIds: SkillIds): HomeworkLog | undefined {
  const date = field(stored, 'd')
  const entries = field(stored, 'q')
  if (typeof date !== 'string' || !Array.isArray(entries)) return undefined
  return {
    date,
    startedAt: count(field(stored, 't')),
    playedMs: count(field(stored, 'ms')),
    entries: entries.filter((entry) => isEntry(entry, skillIds)).map(withoutBrokenQuestion),
  }
}

/** 保存の文字列を読む。何が入っていても、始められる形にして返す */
export function parseSaveData(text: string | null, skillIds: SkillIds): SaveData {
  let stored: unknown
  try {
    stored = JSON.parse(text ?? 'null')
  } catch {
    return newSaveData()
  }
  if (!stored) return newSaveData()
  // いちばん前の版の {known, saved} は、3年生コースの記録
  if (field(stored, 'known')) {
    const fresh = newSaveData()
    return { ...fresh, courses: { ...fresh.courses, '3': readProgress(stored, skillIds['3']) } }
  }
  const courses = newCourses()
  for (const id of COURSE_IDS) courses[id] = readProgress(field(stored, id), skillIds[id])
  const subject = SUBJECTS.find((_, index) => index === field(stored, 'ko')) ?? 'sansu'
  const log = readLog(field(stored, 'log'), skillIds)
  return { courses, subject, ...(log && { log }) }
}

const storedProgress = (progress: CourseProgress) => ({
  known: progress.known,
  saved: progress.helped,
  n: progress.growth,
  f: progress.earlyStops,
  p: progress.pokes,
  form: progress.form,
  got: progress.met,
})

/** 前の版と同じ形の文字列にする */
export function serializeSaveData({ courses, subject, log }: SaveData): string {
  return JSON.stringify({
    ...Object.fromEntries(COURSE_IDS.map((id) => [id, storedProgress(courses[id])])),
    ko: SUBJECTS.indexOf(subject),
    ...(log && { log: { d: log.date, t: log.startedAt, ms: log.playedMs, q: log.entries } }),
  })
}

// 保存が使えない端末（プライベートブラウズなど）でも遊べるように、失敗は飲みこむ
export function loadSaveData(skillIds: SkillIds): SaveData {
  try {
    return parseSaveData(localStorage.getItem(STORAGE_KEY), skillIds)
  } catch {
    return newSaveData()
  }
}

export function storeSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, serializeSaveData(data))
  } catch {
    // 保存できなくても、遊びは続ける
  }
}

/** 新しい版が初めて書く前に、前の版の記録をそのまま控える */
export function keepOldSave(): void {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored !== null && localStorage.getItem(BEFORE_REBUILD_KEY) === null)
      localStorage.setItem(BEFORE_REBUILD_KEY, stored)
  } catch {
    // 控えが残せなくても、遊びは始める
  }
}
