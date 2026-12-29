import { describe, expect, test } from 'vitest'
import { arrowInk, loopInk, strikeInk, type Box } from './strokes'

type Point = { x: number; y: number }

const numbers = (path: string) => (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
const pointsOf = (path: string): Point[] => {
  const all = numbers(path)
  return Array.from({ length: all.length / 2 }, (_, index) => ({ x: all[index * 2] ?? 0, y: all[index * 2 + 1] ?? 0 }))
}
/** M と C だけの線の、通り道 */
function walk(path: string): Point[] {
  const [first, ...rest] = pointsOf(path)
  if (!first) return []
  const steps: Point[] = []
  let from = first
  for (let index = 0; index + 2 < rest.length; index += 3) {
    const [a = from, b = from, to = from] = rest.slice(index, index + 3)
    for (let step = 0; step <= 50; step++) {
      const t = step / 50
      const s = 1 - t
      const mix = (key: 'x' | 'y') =>
        s ** 3 * from[key] + 3 * s * s * t * a[key] + 3 * s * t * t * b[key] + t ** 3 * to[key]
      steps.push({ x: mix('x'), y: mix('y') })
    }
    from = to
  }
  return steps
}
const inside = ({ left, right, top, bottom }: Box, { x, y }: Point) => x > left && x < right && y > top && y < bottom

const box = (left: number, top: number, width = 40): Box => ({ left, right: left + width, top, bottom: top + 24 })
const start = box(100, 0)
const end = box(100, 200)
const middle = box(60, 100, 140)

// 線は毎回少しゆれるので、何度も引いて確かめる
const TIMES = 200

describe('矢印', () => {
  test('使った言葉の下から出て、使われた所のすぐ上で止まる', () => {
    for (let time = 0; time < TIMES; time++) {
      const path = walk(arrowInk(start, end, [], 400, 'left').shaft)
      expect(path[0]?.y).toBeCloseTo(28, 0)
      expect(Math.abs((path[0]?.x ?? 0) - 120)).toBeLessThan(3)
      expect(path.at(-1)?.x).toBeCloseTo(120, 0)
      expect(path.at(-1)?.y).toBeCloseTo(197, 0)
    }
  })

  test.each([
    { detour: 'left', width: 400, side: 'left' },
    { detour: 'right', width: 400, side: 'right' },
    // 右に空きが無ければ、左から回る
    { detour: 'right', width: 205, side: 'left' },
  ] as const)('間の行の字に重ならない（$detour、幅 $width → $side）', ({ detour, width, side }) => {
    for (let time = 0; time < TIMES; time++) {
      const path = walk(arrowInk(start, end, [middle], width, detour).shaft)
      expect(path.filter((point) => inside(middle, point))).toEqual([])
      const beside = path.filter(({ y }) => y > middle.top && y < middle.bottom)
      expect(beside.length).toBeGreaterThan(0)
      expect(beside.every(({ x }) => (side === 'left' ? x < middle.left : x > middle.right))).toBe(true)
    }
  })

  test('左に空きが無ければ、右から回る', () => {
    const wide = box(10, 100, 190)
    const path = walk(arrowInk(start, end, [wide], 400, 'left').shaft)
    expect(path.filter(({ y }) => y > wide.top && y < wide.bottom).every(({ x }) => x > wide.right)).toBe(true)
  })

  test.each([-100, 300])('間に無い行（上から %i）は、よけない', (top) => {
    const path = walk(arrowInk(start, end, [box(60, top, 140)], 400, 'left').shaft)
    expect(Math.min(...path.map(({ x }) => x))).toBeGreaterThan(90)
  })

  test('矢の先は、上から下へ向く', () => {
    const { tip } = arrowInk(start, end, [], 400, 'left')
    const [a, first, b, second] = pointsOf(tip)
    expect(a).toEqual(b)
    for (const barb of [first, second]) expect(barb?.y).toBeLessThan(a?.y ?? 0)
  })
})

test('消し線は、横書きなら横に、縦書きなら縦に引く', () => {
  const span = (path: string) => {
    const points = pointsOf(path)
    const size = (key: 'x' | 'y') =>
      Math.max(...points.map((point) => point[key])) - Math.min(...points.map((point) => point[key]))
    return { x: size('x'), y: size('y') }
  }
  const across = span(strikeInk(120, 24))
  const down = span(strikeInk(24, 120))
  expect(across.x).toBeGreaterThan(120)
  expect(across.y).toBeLessThan(24)
  expect(down.y).toBeGreaterThan(120)
  expect(down.x).toBeLessThan(24)
})

test('囲む丸は、言葉を中に入れる', () => {
  const points = walk(loopInk(120, 30))
  expect(Math.min(...points.map(({ x }) => x))).toBeLessThan(0)
  expect(Math.max(...points.map(({ x }) => x))).toBeGreaterThan(120)
  expect(Math.min(...points.map(({ y }) => y))).toBeLessThan(0)
  expect(Math.max(...points.map(({ y }) => y))).toBeGreaterThan(30)
})
