import { describe, expect, test } from 'vitest'
import { COURSES } from '.'
import { anchored } from './marked'
import { plain } from './rich'
import type { Anchor, Line, ThinkingQuestion } from './types'

const anchors = (line: Line) =>
  (line.marked ?? []).filter((part): part is Anchor => typeof part === 'object' && part.type === 'anchor')
const wordOf = (anchor: Anchor) => plain(anchor.parts)
const tiersOf = (question: ThinkingQuestion) => question.arrange ?? question.good.map((_, index) => [index])

function links(lines: readonly Line[]) {
  return lines.flatMap((line, to) =>
    anchors(line)
      .filter((anchor) => anchor.to)
      .map((target) => {
        const from = lines.findIndex((other) => anchors(other).some((anchor) => anchor.from === target.to))
        const source = lines.flatMap(anchors).find((anchor) => anchor.from === target.to)
        return { from, to, source: source && wordOf(source), target: wordOf(target) }
      }),
  )
}

const skills = Object.values(COURSES).flatMap((course) => course.skills.map((skill) => ({ course: course.id, skill })))

// 数がそのまま移らない矢印。言葉や、割って出した数へつなぐ
const NOT_SAME_NUMBER = [
  'graph',
  'circle',
  'sankaku',
  'length',
  'weight',
  'big',
  'shosu',
  'bai',
  'shikaku',
  'nagasa',
  'fraction',
]

describe.each(skills)('$course $skill.id の矢印', ({ skill }) => {
  const questions = Array.from({ length: 60 }, () => skill.make('ドーナツ')).filter(
    (question): question is ThinkingQuestion => question.form === 'thinking',
  )

  test('印を付けた文は、もとの文と同じ', () => {
    for (const line of questions.flatMap(({ good, pon }) => [...good, ...pon]))
      if (line.marked) {
        const text = line.marked.map((p) => (typeof p === 'object' && p.type === 'anchor' ? wordOf(p) : plain([p])))
        expect(text.join('')).toBe(plain(line.text))
      }
  })

  test('全部の行が、どれか1つの段に入る', () => {
    for (const question of questions)
      expect(
        tiersOf(question)
          .flat()
          .toSorted((a, b) => a - b),
      ).toEqual(question.good.map((_, index) => index))
  })

  test('矢印は、上の段から下の段へ引く', () => {
    for (const question of questions) {
      const tierOf = (line: number) => tiersOf(question).findIndex((tier) => tier.includes(line))
      for (const link of [...links(question.good), ...links(question.pon)]) {
        expect(link.from, `矢印の元が無い: ${JSON.stringify(link)}`).toBeGreaterThanOrEqual(0)
        expect(tierOf(link.from)).toBeLessThan(tierOf(link.to))
      }
    }
  })

  test('正しい考えでは、矢印の元の数が、先にもある', () => {
    if (NOT_SAME_NUMBER.includes(skill.id)) return
    for (const question of questions)
      for (const { source, target } of links(question.good))
        for (const digits of source?.match(/\d+/g) ?? []) expect(target.match(/\d+/g) ?? []).toContain(digits)
  })
})

test('算数の、1行ずつ考える問題には、全部の段に矢印が届く', () => {
  for (const { course, skill } of skills.filter((each) => ['1', '3'].includes(each.course))) {
    const question = skill.make('ドーナツ')
    if (question.form === 'column') continue
    const reached = new Set(links(question.good).map((link) => link.to))
    for (const tier of tiersOf(question).slice(1))
      expect(
        tier.some((line) => reached.has(line)),
        `${course} ${skill.id}: 矢印の来ない段がある`,
      ).toBe(true)
  }
})

test('書き方が壊れていたら止める', () => {
  expect(() => anchored('{a:12')).toThrow('壊れている')
  expect(() => anchored('{:12}')).toThrow('壊れている')
  expect(anchored('12＋3')).toEqual({ text: '12＋3' })
  expect(anchored('{>ab:12}')).toEqual({
    text: '12',
    marked: [{ type: 'anchor', to: 'a', from: 'b', parts: ['12'] }],
  })
})
