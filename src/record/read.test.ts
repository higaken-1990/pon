import { describe, expect, test } from 'vitest'
import { drawQuestion, fingerprint, type GameNote } from '../game/game'
import { THING_NAMES } from '../game/lines'
import { COURSES } from '../lessons'
import { int } from '../lessons/random'
import { isLine, LATEST, type Note } from './log'
import { readLog, readUnclear, redrawQuestion } from './read'
import { batch, notes } from './samples'

const start = Date.parse('2026-12-29T10:00:00+09:00')
const rowsOf = (list: readonly Note[], { device = batch.device, first = 1 } = {}) =>
  list.map(({ what, ...detail }, index) => ({
    device,
    n: first + index,
    at: start + index * 2000,
    what,
    detail: JSON.stringify(detail),
  }))

describe('どの種類の問題も、ログの種から同じ物を作り直せる', () => {
  test.each(Object.values(COURSES).flatMap((course) => course.skills.map((skill) => ({ course, skill }))))(
    '$course.id $skill.id',
    ({ course, skill }) => {
      const prints = new Set<number>()
      for (const right of [false, true])
        for (let index = 0; index < 8 * THING_NAMES.length; index++) {
          const thing = THING_NAMES[index % THING_NAMES.length] ?? THING_NAMES[0]
          const seed = int(0, 2 ** 31 - 1)
          const drawn = drawQuestion({ course, skill, thing, seed, right })
          const print = fingerprint(drawn.question)
          const note: GameNote = { what: 'question', course: course.id, skill: skill.id, thing, seed, print, right }
          expect(isLine({ ...note, n: 1, at: 1 })).toBe(true)
          expect(redrawQuestion(note)).toEqual(drawn)
          if (right && index % THING_NAMES.length === 0) prints.add(print)
        }
      expect(prints.size, 'いつも同じ問題ではない').toBeGreaterThan(1)
    },
  )
})
test('問題を直した後の版では、ちがう問題を見せずに、作り直せないと言う', () => {
  expect(redrawQuestion(notes.question)).toBeNull()
  expect(readLog(rowsOf([notes.question])).join('\n')).toContain('今の版では作り直せない')
})

test('遊んだ様子を、問題と、かかった秒数つきで読める', () => {
  const [course, thing, seed] = [COURSES['1'], THING_NAMES[0], 5]
  const skill = course.skills[0]
  if (!skill) throw new Error('種類が無い')
  const { question, story } = drawQuestion({ course, skill, thing, seed, right: false })
  if (question.form !== 'thinking') throw new Error('考える問題でない')
  const text = readLog(
    rowsOf([
      notes.start,
      { ...notes.question, skill: skill.id, thing, seed, print: fingerprint(question) },
      notes.press,
      { what: 'circle', line: 0, right: false },
      { what: 'choose', choice: 1, right: false },
      { what: 'teach', joke: 0 },
      { what: 'teach', joke: -1 },
      notes.error,
      notes.hide,
    ]),
  )
  expect(text[0]).toBe('■ 端末 3f0c2f0e')
  expect(text[1]).toMatch(/10:00:00 \(0秒\) 開いた（版 573d9a0、画面 800×1180）$/)
  expect(text[2]).toMatch(/10:00:02 \(2秒\) 問題: 1年生コース .+$/)
  expect(text[3]).toBe(`    ${String(story)}`)
  expect(text.filter((line) => line.includes('正しくは')).length).toBeGreaterThan(0)
  expect(text.slice(-7).map((line) => line.replace(/^.*\) /, ''))).toEqual([
    '「まって！」',
    '× 1行目を囲んだ',
    expect.stringMatching(/^× 答えに「.+」を選んだ$/),
    '× とぼけたわけ（1つ目）を選んだ',
    '○ 正しいわけを選んだ',
    'エラー TypeError 1:2345',
    '画面が隠れた',
  ])
})
test('筆算は、式とけたで読める', () => {
  const course = COURSES['3']
  const skill = course.skills.find((one) => one.make('ドーナツ').form === 'column')
  if (!skill) throw new Error('筆算が無い')
  const draw = { course, skill, thing: THING_NAMES[0], seed: 3, right: false }
  const { question } = drawQuestion(draw)
  if (question.form !== 'column') throw new Error('筆算でない')
  const print = fingerprint(question)
  const text = readLog(
    rowsOf([
      { ...notes.question, course: '3', skill: skill.id, thing: draw.thing, seed: 3, print },
      { what: 'circle', line: 1, right: true },
      { what: 'choose', choice: 7, right: false },
    ]),
  )
  expect(text[2]).toContain(`${question.a} ${question.operator} ${question.b} = ${question.answer}（ポンの答え `)
  expect(text[3]).toContain('○ 右から2けた目を囲んだ')
  expect(text[4]).toContain('× 答えに「7」を選んだ')
})
test('端末ごとに分け、届いた順ではなく起きた順に並べ、抜けた所を知らせる', () => {
  const other = '9f0c2f0e-8a51-4b7e-9d1c-0123456789ab'
  const [a, b, c] = rowsOf([notes.start, notes.hide, notes.show])
  if (!a || !b || !c) throw new Error('行が無い')
  const text = readLog([...rowsOf([notes.start], { device: other, first: 5 }), c, a])
  expect(text.map((line) => line.replace(/^.*\) /, ''))).toEqual([
    '■ 端末 3f0c2f0e',
    expect.stringContaining('開いた'),
    '（1 行 届いていない）',
    '画面に戻った',
    '■ 端末 9f0c2f0e',
    expect.stringContaining('開いた'),
  ])
  expect(readLog([{ ...b, detail: '{"memo":"x"}' }])).toContain('（読めない行 2）')
})

describe('「わかりにくい」と伝えられた問題', () => {
  const [course, thing] = [COURSES['1'], THING_NAMES[0]]
  const skill = course.skills[0]
  if (!skill) throw new Error('種類が無い')
  const asked = (seed: number): Note => {
    const print = fingerprint(drawQuestion({ course, skill, thing, seed, right: false }).question)
    return { ...notes.question, skill: skill.id, thing, seed, print }
  }
  const unclear: Note = { what: 'press', button: 'unclear' }

  test('その問題だけを、した事、同じ種類の成績、中身の全部と一緒に出す', () => {
    const wrong: Note = { what: 'circle', line: 0, right: false }
    const other: Note = { ...notes.question, skill: 'hiku' }
    const text = readUnclear(
      rowsOf([
        notes.start,
        other,
        wrong,
        asked(1),
        wrong,
        notes.press,
        asked(2),
        wrong,
        unclear,
        notes.choose,
        asked(3),
      ]),
    )
    expect(text[0]).toBe(`## 1. 1 の ${skill.id}（版 573d9a0）`)
    expect(text.filter((line) => line.startsWith('## '))).toHaveLength(1)
    expect(text[2]).toBe('この種類は 3回 出て、「わかりにくい」は 1回。まちがえた数は、囲む 2回、答え 0回、わけ 0回')
    const did = text.filter((line) => /秒\)/.test(line)).map((line) => line.replace(/^.*秒\) /, ''))
    expect(did).toEqual([
      expect.stringMatching(/^問題: /),
      '× 1行目を囲んだ',
      '「わかりにくい」',
      expect.stringMatching(/^○ 答えに/),
    ])
    const { question, story, reason } = drawQuestion({ course, skill, thing, seed: 2, right: false })
    const shown: unknown = JSON.parse(text.find((line) => line.startsWith('{')) ?? '')
    expect(shown).toMatchObject({ question, story, reason, jokes: skill.teaching.jokes })
  })
  test('ほかの端末の続きや、開き直した後の物は混ぜない', () => {
    const other = '9f0c2f0e-8a51-4b7e-9d1c-0123456789ab'
    expect(readUnclear([...rowsOf([notes.start, asked(1)]), ...rowsOf([unclear], { device: other })])).toEqual([])
    expect(readUnclear(rowsOf([asked(1), notes.start, unclear]))).toEqual([])
  })
  test('今の版で作り直せなければ、どの版で読むかを出す', () => {
    const text = readUnclear(rowsOf([notes.start, notes.question, unclear])).join('\n')
    expect(text).toContain('git switch --detach 573d9a0')
  })
})

test('受け口を通る物なら、でたらめな値でも、読む時に止まらない', () => {
  const course = COURSES['1']
  const [skill, thing, seed] = [course.skills[0], THING_NAMES[0], 5]
  if (!skill) throw new Error('種類が無い')
  const print = fingerprint(drawQuestion({ course, skill, thing, seed, right: false }).question)
  const largest = (note: Note, field: string) => {
    const sizes = Array.from({ length: 54 }, (_, power) => 2 ** power - 1)
    return sizes.findLast((size) => isLine({ ...note, [field]: size, n: 1, at: 1 })) ?? 0
  }
  const extreme: Note[] = [
    { ...notes.question, skill: skill.id, thing, seed, print },
    { ...notes.circle, line: largest(notes.circle, 'line') },
    { ...notes.choose, choice: largest(notes.choose, 'choice') },
    { ...notes.teach, joke: largest(notes.teach, 'joke') },
    { what: 'press', button: 'unclear' },
  ]
  // 問題より先に答えが来る、順番のおかしい物も混ぜる
  const rows = rowsOf([...extreme.slice(1), ...extreme]).map((row) => ({ ...row, at: LATEST }))
  for (const { detail, ...row } of rows)
    expect(isLine({ ...JSON.parse(detail), what: row.what, n: row.n, at: row.at })).toBe(true)
  expect(readLog(rows).length).toBeGreaterThan(rows.length)
  expect(readUnclear(rows).join('\n')).toContain('「わかりにくい」')
  // 前に入ってしまった物があっても、その行だけを読めないと言う
  expect(readLog(rows.map((row) => ({ ...row, at: LATEST + 1 })))).toContain('（読めない行 1）')
})
