// 保存データ。公開中の版で遊んだ記録をそのまま読めて、書いた記録は前の版に戻しても読めること
import type { CourseId } from '../lessons/types'
import { FORM_IDS, isFormId, newProgress, type CourseProgress, type FormId } from './growth'

const STORAGE_KEY = 'pon'

const COURSE_IDS: readonly CourseId[] = ['1', '3', 'k1', 'k3', 'e3']

/** 教科ごとに、教えることの id の一覧 */
export type SkillIds = Readonly<Record<CourseId, readonly string[]>>

/** 表紙で選んでいる教科。保存では添字の数 */
const SUBJECTS = ['sansu', 'kokugo', 'eigo'] as const
export type Subject = (typeof SUBJECTS)[number]

/**
 * 宿題の紙の1問。名前は保存の形のまま（k: 種類、c: コース、r: 考えなおしたか、q: 問題）。
 * q は前の版の形（HTML の文字列を含む）で残っている。新しい版で何を保存するかはまだ決めていないので、
 * 中を読まず、落とさずに持ち回るだけにするために unknown にしている
 */
export type HomeworkEntry = {
  readonly k: string
  readonly c: CourseId
  readonly r?: unknown
  readonly q?: unknown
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

function readLog(stored: unknown, skillIds: SkillIds): HomeworkLog | undefined {
  const date = field(stored, 'd')
  const entries = field(stored, 'q')
  if (typeof date !== 'string' || !Array.isArray(entries)) return undefined
  return {
    date,
    startedAt: count(field(stored, 't')),
    playedMs: count(field(stored, 'ms')),
    entries: entries.filter((entry) => isEntry(entry, skillIds)),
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
