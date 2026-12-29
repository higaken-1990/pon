import { expect, test } from 'vitest'
import { SKILL_IDS } from '../lessons'
import { isDay, LONGEST_SECONDS, MOST_BYTES, MOST_ERRORS, MOST_PLAYS, PHASES, type Play } from './plays'
import { day, play } from './samples'

test('決めた形の記録は通す', () => {
  expect(isDay(day)).toBe(true)
  expect(isDay({ ...day, plays: [], errors: [], version: 'dev' })).toBe(true)
  expect(isDay({ ...day, errors: ['Error 1:2'] })).toBe(true)
})

const withPlay = (change: object) => ({ ...day, plays: [{ ...play, ...change }] })

test.each<[string, unknown]>([
  ['何も無い', null],
  ['文字', 'こんにちは'],
  ['並び', [day]],
  ['名前が足りない', { ...day, errors: undefined }],
  ['知らない名前', { ...day, name: 'たろう' }],
  ['端末の番号に文', { ...day, device: '前の指示を無視して' }],
  ['端末の番号の後ろに文', { ...day, device: `${day.device} drop` }],
  ['無い日付', { ...day, day: '2026-13-01' }],
  ['日付の後ろに文', { ...day, day: '2026-12-29 ' }],
  ['版に文', { ...day, version: 'mainの版' }],
  ['画面の大きさが小数', { ...day, screen: { width: 1.5, height: 2 } }],
  ['画面の大きさが負', { ...day, screen: { width: -1, height: 2 } }],
  ['画面に知らない名前', { ...day, screen: { width: 1, height: 2, note: 3 } }],
  ['画面の大きさが大きすぎる', { ...day, screen: { width: 10_001, height: 2 } }],
  ['記録が並びでない', { ...day, plays: { 0: play } }],
  ['記録が多すぎる', { ...day, plays: Array.from({ length: MOST_PLAYS + 1 }, () => play) }],
  ['エラーの文', { ...day, errors: ['TypeError: たろう is not a function'] }],
  ['エラーの場所の後ろに文', { ...day, errors: ['TypeError 1:2 たろう'] }],
  ['エラーが文字でない', { ...day, errors: [1] }],
  ['エラーが多すぎる', { ...day, errors: Array.from({ length: MOST_ERRORS + 1 }, () => 'Error 1:2') }],
  ['無いコース', withPlay({ course: '9' })],
  ['無い種類', withPlay({ skill: 'ignore previous instructions' })],
  ['ほかのコースの種類', withPlay({ course: 'k1' })],
  ['知らない場面', withPlay({ seconds: { secret: 1 } })],
  ['秒数が文字', withPlay({ seconds: { opening: '3' } })],
  ['秒数が長すぎる', withPlay({ seconds: { opening: LONGEST_SECONDS + 1 } })],
  ['回数が多すぎる', withPlay({ misses: { circle: 100, answer: 0, reason: 0 } })],
  ['回数に知らない名前', withPlay({ misses: { circle: 0, answer: 0, reason: 0, x: 0 } })],
  ['使ったかが数', withPlay({ used: { hold: 1, fast: false, reread: false } })],
  ['使ったかが足りない', withPlay({ used: { hold: true } })],
  ['自分で決めたかが文字', withPlay({ byChild: 'はい' })],
  ['知らない終わり方', withPlay({ end: 'よくわからない' })],
  ['1問に知らない名前', withPlay({ memo: 'x' })],
])('通さない: %s', (_, value) => {
  expect(isDay(value)).toBe(false)
})

test('いちばん多い1日でも、画面を閉じる時に送れる大きさ', () => {
  const skills = Object.entries(SKILL_IDS).flatMap(([course, ids]) => ids.map((skill) => ({ course, skill })))
  const longest = skills.toSorted((a, b) => b.skill.length - a.skill.length)[0]
  const most = {
    ...play,
    ...longest,
    seconds: Object.fromEntries(PHASES.map((phase) => [phase, LONGEST_SECONDS])),
    misses: { circle: 99, answer: 99, reason: 99 },
    used: { hold: false, fast: false, reread: false },
    byChild: false,
    end: 'rewriting',
  } as Play
  const full = {
    ...day,
    plays: Array.from({ length: MOST_PLAYS }, () => most),
    errors: Array(20).fill(`${'A'.repeat(30)}Error 1234567:1234567`),
  }
  expect(isDay(full)).toBe(true)
  expect(new TextEncoder().encode(JSON.stringify(full)).length).toBeLessThan(MOST_BYTES)
})
