// テストで使う、正しい記録
import type { Day, Play } from './plays'

export const play: Play = {
  course: '1',
  skill: 'tasu',
  seconds: { opening: 3, writing: 8, asking: 4, choosing: 12, ready: 2 },
  misses: { circle: 1, answer: 0, reason: 2 },
  used: { hold: true, fast: false, reread: false },
  byChild: true,
  end: 'ready',
}
export const day: Day = {
  device: '3f0c2f0e-8a51-4b7e-9d1c-0123456789ab',
  day: '2026-12-29',
  version: '573d9a0',
  screen: { width: 800, height: 1180 },
  plays: [play],
  errors: ['TypeError 1:2345'],
}
