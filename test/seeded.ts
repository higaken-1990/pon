/** Math.random を決まった並びにして実行する。失敗した種をそのまま再現できる */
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
