// しゅくだいの紙に使う記録。画面を知らない
import type { CourseId } from '../lessons/types'
import type { CourseProgress } from './growth'
import { forPaper, type HomeworkEntry, type HomeworkLog, type SaveData, type SavedQuestion } from './save'

export type { HomeworkEntry, HomeworkLog, SavedQuestion }

/** 紙の1問に選べる記録 */
export type SheetChoice = HomeworkEntry & { readonly v: SavedQuestion }

/** 途中で席を立っても、1問はここまで */
const LONGEST_MS = 5 * 60 * 1000

const two = (value: number) => String(value).padStart(2, '0')

/** 端末の日付。'YYYY-MM-DD' */
export const dayOf = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`

type NewEntry = {
  skill: string
  course: CourseId
  /** 考えなおして教えた */
  retried: boolean
  saved?: SavedQuestion
  /** この問題を始めた時刻 */
  startedAt: number
  now: Date
}

/** 教えた1問を足す。日付が変わっていたら、新しい記録にする */
export function addEntry(log: HomeworkLog | undefined, entry: NewEntry): HomeworkLog {
  const { skill, course, retried, saved, startedAt, now } = entry
  const date = dayOf(now)
  const today = log?.date === date ? log : { date, startedAt, playedMs: 0, entries: [] }
  const added: HomeworkEntry = {
    k: skill,
    c: course,
    r: retried ? 1 : 0,
    ...(saved && { v: { ...saved, question: forPaper(saved.question) } }),
  }
  return {
    ...today,
    playedMs: today.playedMs + Math.min(now.getTime() - startedAt, LONGEST_MS),
    entries: [...today.entries, added],
  }
}

/** 先生に見せる1問の候補。種類ごとに1つ（考えなおした問題が先）で、後ろから4つ */
export function sheetChoices(log: HomeworkLog | undefined): SheetChoice[] {
  const bySkill = new Map<string, SheetChoice>()
  for (const entry of log?.entries ?? []) {
    const { v } = entry
    if (!v) continue
    const kept = bySkill.get(entry.k)
    if (!kept || Boolean(entry.r) || !kept.r) bySkill.set(entry.k, { ...entry, v })
  }
  return [...bySkill.values()].slice(-4)
}

/** きょうより前の記録を、何日分残すか */
const PAST_DAYS = 7

/** 過ぎた日の記録。問題の中身は、紙に選べる分だけ残す */
function settled(log: HomeworkLog): HomeworkLog {
  const needed = new Set(sheetChoices(log).map(({ v }) => v))
  return { ...log, entries: log.entries.map(({ k, c, r, v }) => ({ k, c, r, ...(v && needed.has(v) && { v }) })) }
}

/** 教えた1問を保存に足す。日付が変わっていたら、前の記録を過ぎた日の方へ移す */
export function withEntry(save: SaveData, entry: NewEntry): SaveData {
  const { log: before, past = [] } = save
  const log = addEntry(before, entry)
  if (!before || before.date === log.date) return { ...save, log }
  const others = past.filter(({ date }) => date !== before.date)
  return { ...save, log, past: [settled(before), ...others].slice(0, PAST_DAYS) }
}

/** 紙にできる日。新しい日が先 */
export const sheetDays = ({ log, past = [] }: SaveData): HomeworkLog[] =>
  [...(log ? [log] : []), ...past].filter(
    (day, index, days) => sheetChoices(day).length > 0 && days.findIndex(({ date }) => date === day.date) === index,
  )

/** その日の終わりまでに、全部で助けた数 */
export function helpedBy(day: HomeworkLog, { courses, log, past = [] }: SaveData): number {
  const later = [...(log ? [log] : []), ...past].filter(({ date }) => date > day.date)
  return helpedInTotal(courses) - later.reduce((sum, { entries }) => sum + entries.length, 0)
}

/** いままでに全部で助けた数 */
export const helpedInTotal = (courses: Readonly<Record<CourseId, CourseProgress>>) =>
  Object.values(courses).reduce((total, { helped }) => total + helped, 0)

/** きょう教えた数。日付が変わっていれば 0 */
export const helpedToday = (log: HomeworkLog | undefined, now = new Date()) =>
  log?.date === dayOf(now) ? log.entries.length : 0
