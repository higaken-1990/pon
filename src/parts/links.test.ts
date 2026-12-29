import { describe, expect, test } from 'vitest'
import type { Line } from '../lessons/types'
import { isBigEnough } from './FlowerPad'
import { linksOf, type Row } from './Thinking'

const anchor = (names: { from?: string; to?: string }) => ({ type: 'anchor' as const, ...names, parts: ['5'] })
const line = (...marked: NonNullable<Line['marked']>): Line => ({ text: 'x', voice: 'x', marked })
const plain: Line = { text: 'x', voice: 'x' }
const row = (each: Line, state: Row['state'] = 'written'): Row => ({ line: each, state })

const split = line(anchor({ from: 'a' }), 'と', anchor({ from: 'b' }))
const usesA = line(anchor({ to: 'a' }))
const usesB = line(anchor({ to: 'b' }))
const TIERS = [[0], [1], [2]]

describe('考えをつなぐ矢印', () => {
  test('印のある言葉どうしをつなぐ', () => {
    expect(linksOf([row(split), row(usesA), row(usesB)], TIERS, false)).toEqual([
      { from: 'a', to: 'a', red: false },
      { from: 'b', to: 'b', red: false },
    ])
  })

  test('まだ書いていない行へは引かない', () => {
    expect(linksOf([row(split), row(usesA), row(usesB, 'blank')], TIERS, false)).toEqual([
      { from: 'a', to: 'a', red: false },
    ])
  })

  test('出どころの無い印には引かない', () => {
    expect(linksOf([row(plain), row(usesA)], [[0], [1]], false)).toEqual([])
  })

  test('囲んだ行から出る矢印と、書き直した行へ入る矢印は赤い', () => {
    const red = (...states: Row['state'][]) =>
      linksOf([row(split, states[0]), row(usesA, states[1])], [[0], [1]], false).map((link) => link.red)
    expect(red('circled', 'written')).toEqual([true])
    expect(red('written', 'mended')).toEqual([true])
    expect(red('mended', 'written')).toEqual([false])
    expect(red('written', 'circled')).toEqual([false])
  })

  test('印の無い考えは、chained の時だけ、段の頭どうしをつなぐ', () => {
    const rows = [row(plain), row(plain), row(plain, 'circled'), row(plain)]
    const tiers = [[0], [1, 2], [3]]
    expect(linksOf(rows, tiers, false)).toEqual([])
    expect(linksOf(rows, tiers, true)).toEqual([
      { from: 'row0', to: 'row1', red: false },
      { from: 'row1', to: 'row3', red: false },
      { from: 'row2', to: 'row3', red: true },
    ])
  })

  test('chained でも、まだ書いていない行にはつながない', () => {
    expect(linksOf([row(plain), row(plain, 'blank')], [[0], [1]], true)).toEqual([])
  })
})

describe('はなまると言える大きさ', () => {
  const circle = { length: 200, left: 0, right: 60, top: 0, bottom: 60 }
  test('ぐるっと大きい丸', () => expect(isBigEnough(circle)).toBe(true))
  test.each([
    ['短い線', { length: 150 }],
    ['横だけに長い線', { bottom: 34 }],
    ['縦だけに長い線', { right: 34 }],
  ])('%s では足りない', (_, change) => expect(isBigEnough({ ...circle, ...change })).toBe(false))
})
