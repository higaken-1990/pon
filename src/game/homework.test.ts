import { describe, expect, test } from 'vitest'
import { addEntry, dayOf, helpedInTotal, sheetChoices, type HomeworkLog, type SavedQuestion } from './homework'
import { newSaveData } from './save'

const saved = (reason: string): SavedQuestion => ({
  thing: 'ドーナツ',
  story: 'おはなし',
  reason,
  question: { form: 'column', operator: '＋', a: 1, b: 2, answer: 3, good: [], pon: [] },
})

const at = (day: number, hour: number, minute: number) => new Date(2026, 11, day, hour, minute)

const add = (log: HomeworkLog | undefined, now: Date, startedAt = now.getTime() - 1000) =>
  addEntry(log, { skill: 'mul', course: '3', retried: false, startedAt, now })

describe('日付', () => {
  test('端末の日付を、2けたでそろえて書く', () => {
    expect(dayOf(new Date(2026, 0, 2, 0, 0))).toBe('2026-01-02')
    expect(dayOf(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31')
  })
})

describe('記録を足す', () => {
  test('最初の1問で、始めた時刻と日付が決まる', () => {
    const now = at(28, 10, 1)
    const log = addEntry(undefined, {
      skill: 'mul',
      course: '3',
      retried: true,
      saved: saved('わけ'),
      startedAt: at(28, 10, 0).getTime(),
      now,
    })
    expect(log).toEqual({
      date: '2026-12-28',
      startedAt: at(28, 10, 0).getTime(),
      playedMs: 60_000,
      entries: [{ k: 'mul', c: '3', r: 1, v: saved('わけ') }],
    })
  })

  test('v が無い1問には、v を書かない', () => {
    expect(add(undefined, at(28, 10, 0)).entries).toStrictEqual([{ k: 'mul', c: '3', r: 0 }])
  })

  test('同じ日は足し続け、日付が変わったら新しくする', () => {
    const first = add(undefined, at(28, 10, 0))
    const second = add(first, at(28, 23, 59))
    expect(second.entries).toHaveLength(2)
    expect(second.startedAt).toBe(first.startedAt)
    expect(second.playedMs).toBe(2000)
    const next = add(second, at(29, 0, 0))
    expect(next).toMatchObject({ date: '2026-12-29', startedAt: at(29, 0, 0).getTime() - 1000, playedMs: 1000 })
    expect(next.entries).toHaveLength(1)
  })

  test('1問は5分まで', () => {
    const now = at(28, 10, 0)
    for (const [spent, counted] of [
      [299_999, 299_999],
      [300_000, 300_000],
      [3_600_000, 300_000],
    ] as const)
      expect(add(undefined, now, now.getTime() - spent).playedMs).toBe(counted)
  })
})

describe('紙の1問の候補', () => {
  const log = (...entries: HomeworkLog['entries']): HomeworkLog => ({
    date: '2026-12-28',
    startedAt: 0,
    playedMs: 0,
    entries,
  })
  const entry = (k: string, r: number, reason?: string) => ({
    k,
    c: '3' as const,
    r,
    ...(reason !== undefined && { v: saved(reason) }),
  })
  const picked = (value: HomeworkLog) => sheetChoices(value).map((choice) => choice.v.reason)

  test('v がある記録だけ', () => {
    expect(picked(log(entry('a', 1), { k: 'b', c: '3', q: { good: [], pon: [] } }, entry('c', 0, 'c')))).toEqual(['c'])
    expect(sheetChoices(undefined)).toEqual([])
  })

  test('種類ごとに1つ。考えなおした問題が先、同じなら後の問題', () => {
    expect(picked(log(entry('a', 1, '考えなおし'), entry('a', 0, '後の1回')))).toEqual(['考えなおし'])
    expect(picked(log(entry('a', 0, '1回'), entry('a', 1, '考えなおし')))).toEqual(['考えなおし'])
    expect(picked(log(entry('a', 0, '前'), entry('a', 0, '後')))).toEqual(['後'])
    expect(picked(log(entry('a', 1, '前'), entry('a', 1, '後')))).toEqual(['後'])
  })

  test('後ろから4つ。並びは種類が初めて出た順', () => {
    const entries = ['a', 'b', 'c', 'd', 'e'].map((k) => entry(k, 0, k))
    expect(picked(log(...entries, entry('b', 0, 'b2')))).toEqual(['b2', 'c', 'd', 'e'])
  })
})

test('全部のコースで助けた数を足す', () => {
  const { courses } = newSaveData()
  const helped = (value: number) => ({ ...courses['1'], helped: value })
  expect(helpedInTotal({ '1': helped(1), '3': helped(2), k1: helped(4), k3: helped(8), e3: helped(16) })).toBe(31)
})
