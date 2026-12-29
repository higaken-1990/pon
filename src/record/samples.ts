// テストで使う、正しいログ
import type { Batch, Line, Note } from './log'

const at = Date.parse('2026-12-29T10:00:00+09:00')
/** ログの種類ごとに1つずつ */
export const notes: { [W in Note['what']]: Extract<Note, { what: W }> } = {
  start: { what: 'start', version: '573d9a0', width: 800, height: 1180 },
  question: { what: 'question', course: '1', skill: 'tasu', thing: 'ドーナツ', seed: 7, print: 1, right: false },
  phase: { what: 'phase', phase: 'opening' },
  press: { what: 'press', button: 'hold' },
  circle: { what: 'circle', line: 1, right: false },
  choose: { what: 'choose', choice: 2, right: true },
  teach: { what: 'teach', joke: -1 },
  hide: { what: 'hide' },
  show: { what: 'show' },
  error: { what: 'error', name: 'TypeError 1:2345' },
}
export const lines: readonly Line[] = Object.values(notes).map((note, index) => ({
  ...note,
  n: index + 1,
  at: at + index * 1000,
}))
export const batch: Batch = { device: '3f0c2f0e-8a51-4b7e-9d1c-0123456789ab', lines }
