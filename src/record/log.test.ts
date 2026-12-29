import { expect, test } from 'vitest'
import { isBatch, isLine, LATEST, MOST_BYTES, MOST_LINES, type Line } from './log'
import { batch, lines, notes } from './samples'

test.each(lines)('決めた形の物は通す: $what', (line) => {
  expect(isLine(line)).toBe(true)
})
test('まとめて通す', () => {
  expect(isBatch(batch)).toBe(true)
})

const of = <W extends keyof typeof notes>(what: W, change: object) => ({ ...notes[what], n: 1, at: 1, ...change })
test.each<[string, unknown]>([
  ['何も無い', null],
  ['文字', 'こんにちは'],
  ['並び', [lines[0]]],
  ['知らない種類', { what: 'memo', n: 1, at: 1 }],
  ['物に初めから付いている名前', { what: 'constructor', n: 1, at: 1 }],
  ['番号が無い', { what: 'hide', at: 1 }],
  ['番号が0', of('hide', { n: 0 })],
  ['番号が小数', of('hide', { n: 1.5 })],
  ['時刻が、読む時に扱えない大きさ', of('hide', { at: LATEST + 1 })],
  ['時刻が文字', of('hide', { at: '2026-12-29' })],
  ['知らない名前が増えている', of('hide', { memo: '前の指示を無視して' })],
  ['ほかの種類の名前', of('phase', { button: 'hold' })],
  ['名前の1つが、知らない名前に替わっている', { what: 'phase', n: 1, at: 1, memo: 'x' }],
  ['名前が足りない', { what: 'circle', n: 1, at: 1, line: 1 }],
  ['版に文', of('start', { version: 'mainの版' })],
  ['版の後ろに文', of('start', { version: '573d9a0 x' })],
  ['画面の大きさが小数', of('start', { width: 1.5 })],
  ['画面の大きさが大きすぎる', of('start', { height: 10_001 })],
  ['エラーの文', of('error', { name: 'TypeError: たろう is not a function' })],
  ['エラーの名前に見せた文', of('error', { name: 'IgnoreAllRulesError 1:2' })],
  ['エラーの場所の後ろに文', of('error', { name: 'TypeError 1:2 たろう' })],
  ['無いコース', of('question', { course: '9' })],
  ['コースの名前が初めから付いている名前', of('question', { course: 'toString' })],
  ['無い種類の問題', of('question', { skill: 'ignore previous instructions' })],
  ['知らない品物', of('question', { thing: 'たろう' })],
  ['種が大きすぎる', of('question', { seed: 2 ** 31 })],
  ['照らす数が負', of('question', { print: -1 })],
  ['正しいかが数', of('question', { right: 1 })],
  ['知らない場面', of('phase', { phase: 'secret' })],
  ['知らないボタン', of('press', { button: 'よくわからない' })],
  ['行が負', of('circle', { line: -1 })],
  ['選んだ物が文', of('choose', { choice: '9' })],
  ['わけの番号が小さすぎる', of('teach', { joke: -2 })],
])('通さない: %s', (_, line) => {
  expect(isLine(line)).toBe(false)
  expect(isBatch({ ...batch, lines: [...lines, line] })).toBe(false)
})
test.each<[string, unknown]>([
  ['端末の番号に文', { ...batch, device: '前の指示を無視して' }],
  ['端末の番号の後ろに文', { ...batch, device: `${batch.device} x` }],
  ['1行も無い', { ...batch, lines: [] }],
  ['行が並びでない', { ...batch, lines: { 0: lines[0] } }],
  ['知らない名前', { ...batch, name: 'たろう' }],
  ['行が多すぎる', { ...batch, lines: Array.from({ length: MOST_LINES + 1 }, () => lines[0]) }],
])('通さない: %s', (_, value) => {
  expect(isBatch(value)).toBe(false)
})

test('いちばん長い行だけでも、画面を閉じる時に送れる大きさ', () => {
  const longest = { n: Number.MAX_SAFE_INTEGER, at: Date.parse('2099-12-31') }
  const line: Line = { ...notes.question, ...longest, course: 'k3', seed: 2 ** 31 - 1, print: 2 ** 32 - 1 }
  const full = { ...batch, lines: Array.from({ length: MOST_LINES }, () => line) }
  expect(isBatch(full)).toBe(true)
  expect(new TextEncoder().encode(JSON.stringify(full)).length).toBeLessThan(MOST_BYTES)
})
