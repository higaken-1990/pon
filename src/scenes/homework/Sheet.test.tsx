import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { afterEach, expect, test } from 'vitest'
import '../../design/theme.css'
import { COURSES } from '../../lessons'
import type { CourseId } from '../../lessons/types'
import { extraQuestionFor } from './extraQuestion'
import { Sheet } from './Sheet'
import './sheet.css'

const question = { form: 'column', operator: '＋', a: 1, b: 2, answer: 3, good: [], pon: [] } as const
const holder = document.body.appendChild(document.createElement('div'))
let root = createRoot(holder)
afterEach(() => {
  root.unmount()
  root = createRoot(holder)
})

/** 紙の、いつ何をやったかの2つの文。左が日付と時刻、右が学年と教科 */
async function topOf(course: CourseId, start: Date, minutes: number, others: readonly CourseId[] = []) {
  const k = COURSES[course].skills[0]?.id ?? ''
  const v = { thing: 'ドーナツ', story: 'はなし', reason: 'わけ', question } as const
  const choice = { k, c: course, v }
  const log = {
    date: '',
    startedAt: start.getTime(),
    playedMs: minutes * 60_000,
    entries: [choice, ...others.map((c) => ({ k, c }))],
  }
  const extra = extraQuestionFor(choice)
  flushSync(() => root.render(<Sheet log={log} choice={choice} extra={extra} total={1} form="egg" />))
  await document.fonts.ready
  const [, when, what] = holder.querySelectorAll<HTMLElement>('.k-top p')
  if (!when || !what) throw new Error('紙の頭が無い')
  return { when, what }
}

test.each([
  ['1', [19, 46], 28, '12月29日（火）　ごご7じ46ぷんから 28ぷんかん やったよ'],
  ['1', [7, 30], 5, '12月29日（火）　ごぜん7じはんから 5ふんかん やったよ'],
  ['3', [19, 46], 28, '12月29日（火）　午後7時46分から 28分間 やったよ'],
  ['3', [12, 30], 0, '12月29日（火）　午後12時半から 1分間 やったよ'],
] as const)('%s のコースで %s に始めて %s 分: %s', async (course, [hour, minute], minutes, text) => {
  const { when } = await topOf(course, new Date(2026, 11, 29, hour, minute), minutes)
  expect(when.textContent).toBe(text)
})

test.each(['1', '3'] as const)('いちばん長い時刻でも、1行で、名前を書く幅が残る（%s のコース）', async (course) => {
  const { when, what } = await topOf(course, new Date(2026, 11, 29, 11, 58), 128)
  const range = document.createRange()
  range.selectNodeContents(when)
  const boxes = [...range.getClientRects()]
  expect(new Set(boxes.map(({ top }) => Math.round(top))).size).toBe(1)
  const { left, width } = what.getBoundingClientRect()
  expect(Math.max(...boxes.map(({ right }) => right))).toBeLessThan(left)
  // 1mm は 96/25.4 px。手で名前を書くのに、4cm は要る
  expect(width).toBeGreaterThan((40 * 96) / 25.4)
})

test.each([
  ['1', ['k1', '1'], '1年生 さんすう・こくご'],
  ['3', ['k3', 'e3'], '3年生 算数・国語・外国語活動'],
] as const)('同じ日に別の教科もやった時は、学年を1度だけ書き、枠から切れない: %s %s', async (course, others, text) => {
  const { what } = await topOf(course, new Date(2026, 11, 29, 19, 46), 28, others)
  expect(what.textContent).toBe(text)
  const top = what.parentElement
  expect(top?.scrollHeight).toBeLessThanOrEqual(top?.clientHeight ?? 0)
})
