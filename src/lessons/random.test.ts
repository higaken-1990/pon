import { expect, test } from 'vitest'
import { deal, redraw, take } from './random'

test('deal は、全部出しきるまで同じものを引かず、配り直しでも続けない', () => {
  const items = ['a', 'b', 'c']
  let last = ''
  for (let round = 0; round < 200; round++) {
    const dealt = items.map(() => deal(items))
    expect(dealt.toSorted()).toEqual(items)
    expect(dealt[0]).not.toBe(last)
    last = dealt[2] ?? ''
  }
})

test('take は、重ならないように選び、元の並びを変えない', () => {
  const items = [1, 2, 3, 4]
  for (let i = 0; i < 100; i++) expect(new Set(take(items, 3)).size).toBe(3)
  expect(items).toEqual([1, 2, 3, 4])
})

test('redraw は、合うものが出るまで引き、無ければ固まらずに止まる', () => {
  let count = 0
  expect(redraw(() => (++count < 5 ? null : count))).toBe(5)
  expect(() => redraw(() => null)).toThrow('条件に合う問題が無い')
})
