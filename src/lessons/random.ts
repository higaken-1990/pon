/** a から b まで（両端を含む）の整数 */
export const int = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))

/** 1つ選ぶ。空の配列は渡さない */
export function pick<T>(items: readonly T[]): T {
  const item = items[int(0, items.length - 1)]
  if (item === undefined) throw new Error('空の配列からは選べない')
  return item
}

/** 重ならないように count 個選ぶ */
export function take<T>(items: readonly T[], count: number): T[] {
  const rest = [...items]
  return Array.from({ length: count }, () => rest.splice(int(0, rest.length - 1), 1)).flat()
}

const bags = new WeakMap<readonly unknown[], { rest: unknown[]; last?: unknown }>()

/** 全部出しきるまで、同じものを引かない。配り直した直後も、同じものは続けない */
export function deal<T>(items: readonly T[]): T {
  const bag = bags.get(items) ?? { rest: [] }
  bags.set(items, bag)
  if (bag.rest.length === 0) {
    bag.rest = take(items, items.length)
    if (bag.rest.length > 1 && bag.rest[0] === bag.last) bag.rest.push(bag.rest.shift())
  }
  const item = bag.rest.shift() as T
  bag.last = item
  return item
}

/** 条件に合うものが出るまで引き直す。合うものが無い作りになっていたら、固まらずに止める */
export function redraw<T>(draw: () => T | null): T {
  for (let i = 0; i < 1000; i++) {
    const drawn = draw()
    if (drawn !== null) return drawn
  }
  throw new Error('1000回引いても、条件に合う問題が無い')
}

/** Math.random を決まった並びにして実行する。同じ種なら、同じ物ができる */
export function seeded<T>(seed: number, work: () => T): T {
  const original = Math.random
  let state = seed >>> 0
  Math.random = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  try {
    return work()
  } finally {
    Math.random = original
  }
}
