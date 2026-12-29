import { describe, expect, test } from 'vitest'
import { Game, type Page, type Stage } from '../../game/game'
import { newSaveData } from '../../game/save'
import type { ColumnQuestion, Digit, Line, ThinkingQuestion } from '../../lessons/types'
import { cellsOf, isGrowing, rowsOf, tiersOf } from './view'

const never = () => new Promise<void>(() => {})
const quiet: Stage = {
  speak: never,
  hush() {},
  sound() {},
  music() {},
  wait: never,
  now: () => new Date(2026, 11, 29),
  calm: () => true,
  store() {},
  note() {},
}
/** 本物の進行が作ったページを土台にする */
function pageWith(change: Partial<Page>): Page {
  const game = new Game(newSaveData(), quiet)
  game.open('3')
  const { page } = game.getState()
  if (!page) throw new Error('ページが無い')
  return { ...page, ...change }
}

const line = (text: string): Line => ({ text, voice: text })
const thinking: ThinkingQuestion = {
  form: 'thinking',
  layout: 'rows',
  story: 'x',
  good: [line('1'), line('2'), line('3')],
  pon: [line('1'), line('9'), line('8')],
  wrongAt: 1,
  choices: ['2', '9', '4'],
  hint: 'x',
  oops: 'x',
}
const states = (change: Partial<Page>) =>
  rowsOf(pageWith({ question: thinking, ...change }), thinking).map(({ line: { text }, was, state }) => [
    text,
    was,
    state,
  ])

describe('考えの行', () => {
  test('書いた所までを見せる', () => {
    expect(states({ phase: 'writing', written: 1 })).toEqual([
      ['1', undefined, 'written'],
      ['9', undefined, 'blank'],
      ['8', undefined, 'blank'],
    ])
  })
  test('囲んだ行に、赤い丸を付ける', () => {
    expect(states({ phase: 'choosing', written: 3, found: 1 }).map(([, , state]) => state)).toEqual([
      'written',
      'circled',
      'written',
    ])
  })
  test('正しい答えを選ぶと、その行だけ直る。後の行は、わけを教えてから直る', () => {
    expect(states({ phase: 'teaching', written: 3, found: 1, corrected: true })).toEqual([
      ['1', undefined, 'written'],
      ['2', '9', 'mended'],
      ['8', undefined, 'written'],
    ])
    expect(states({ phase: 'rewriting', written: 3, found: 1, corrected: true, mended: 2 })[2]).toEqual([
      '8',
      undefined,
      'written',
    ])
    expect(states({ phase: 'praise', written: 3, found: 1, corrected: true, mended: 3 })).toEqual([
      ['1', undefined, 'written'],
      ['2', '9', 'mended'],
      ['3', '8', 'mended'],
    ])
  })
})

test('段の指定が無ければ、1行ずつ縦に並べる', () => {
  expect(tiersOf(thinking)).toEqual([[0], [1], [2]])
  expect(tiersOf({ ...thinking, arrange: [[0, 1], [2]] })).toEqual([[0, 1], [2]])
})

describe('筆算のます', () => {
  const digit = (value: number, carry: number): Digit => ({ digit: value, carry, voice: 'x' })
  // 44×7。ポンは一の位のくり上がりを忘れた
  const sum: ColumnQuestion = {
    form: 'column',
    operator: '×',
    a: 44,
    b: 7,
    answer: 308,
    good: [digit(8, 2), digit(0, 3), digit(3, 0)],
    pon: [digit(8, 0), digit(8, 2), digit(2, 0)],
  }
  const cells = (change: Partial<Page>) =>
    cellsOf(pageWith({ question: sum, written: 3, ...change }), sum).map(
      ({ digit: { digit: value, carry }, was, state, carryMended }) => [value, carry, was, state, carryMended],
    )

  test('直す前は、ポンの書いたまま', () => {
    expect(cells({ phase: 'choosing', found: 1 })).toEqual([
      [8, 0, undefined, 'written', false],
      [8, 2, undefined, 'circled', false],
      [2, 0, undefined, 'written', false],
    ])
  })
  test('直した所より右の、忘れたくり上がりも赤で書き足す', () => {
    expect(cells({ phase: 'teaching', found: 1, corrected: true })).toEqual([
      [8, 2, undefined, 'written', true],
      [0, 3, 8, 'mended', true],
      [2, 0, undefined, 'written', false],
    ])
  })
})

test('育つ間と、育った知らせの間は、ポンを大きく見せる', () => {
  const grown = { name: 'めがねポン', how: 'x' }
  expect(isGrowing(pageWith({ phase: 'growing' }))).toBe(true)
  expect(isGrowing(pageWith({ phase: 'snack' }))).toBe(true)
  expect(isGrowing(pageWith({ phase: 'ready', grown }))).toBe(true)
  expect(isGrowing(pageWith({ phase: 'ready' }))).toBe(false)
})
