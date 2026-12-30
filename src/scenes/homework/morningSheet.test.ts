import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { HomeworkLog } from '../../game/homework'
import { newSaveData } from '../../game/save'
import { sheetToShow, shown } from './morningSheet'

let store: Map<string, string>
beforeEach(() => {
  store = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

const question = { form: 'column', operator: '＋', a: 1, b: 2, answer: 3, good: [], pon: [] } as const
const day = (date: string): HomeworkLog => ({
  date,
  startedAt: 0,
  playedMs: 0,
  entries: [{ k: 'mul', c: '3', v: { thing: 'ドーナツ', story: 'はなし', reason: 'わけ', question } }],
})
const save = (log: string, ...past: string[]) => ({ ...newSaveData(), log: day(log), past: past.map(day) })
const noon = new Date(2026, 11, 30, 12)
const found = (data: ReturnType<typeof save>) => sheetToShow(data, noon)?.date

test('きょうより前で、いちばん新しい日の紙を、1度だけ出す', () => {
  expect(found(save('2026-12-29', '2026-12-27'))).toBe('2026-12-29')
  shown(day('2026-12-29'))
  expect(found(save('2026-12-29', '2026-12-27'))).toBeUndefined()
  expect(sheetToShow(save('2026-12-30', '2026-12-29'), new Date(2026, 11, 31))?.date).toBe('2026-12-30')
})

test('きょうの分は、まだ出さない。きょう遊んだ後に開いても、前の日の分は出す', () => {
  expect(found(save('2026-12-30'))).toBeUndefined()
  expect(found(save('2026-12-30', '2026-12-28'))).toBe('2026-12-28')
})

test('遊んだことが無い時と、紙にできる問題が無い日は出さない', () => {
  expect(sheetToShow(newSaveData(), noon)).toBeNull()
  const empty = { ...day('2026-12-29'), entries: [{ k: 'mul', c: '3' as const }] }
  expect(sheetToShow({ ...newSaveData(), log: empty }, noon)).toBeNull()
})

test('保存を読めない端末では出さず、止まりもしない', () => {
  vi.stubGlobal('localStorage', undefined)
  expect(found(save('2026-12-29'))).toBeUndefined()
  expect(() => shown(day('2026-12-29'))).not.toThrow()
})
