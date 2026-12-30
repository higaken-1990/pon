import { expect, test } from 'vitest'
import { expectKnownKanji, expectSpeakable } from '../../test/rules'
import { COURSES } from '../lessons'
import { CHEERS, cheerOf, INVITES } from './cheer'

const asked = (course: string, skill: string) => ({ what: 'question', detail: JSON.stringify({ course, skill }) })
const praise = { what: 'phase', detail: '{"phase":"praise"}' }

test('はなまるまで行った問題だけを数え、名前は新しい方から2つ', () => {
  const [a, b, c] = COURSES['3'].skills.map(({ id, teaching }) => ({ id, learned: teaching.learned }))
  if (!a || !b || !c) throw new Error('種類が足りない')
  const rows = [a, b, c, c].flatMap(({ id }) => [asked('3', id), praise])
  const text = cheerOf('いち', [...rows, asked('3', a.id), { what: 'phase', detail: '{"phase":"asking"}' }], 0)
  expect(text?.split('\n')).toEqual([
    '**いちせんせい、きのうは 4もん おしえてくれて ありがとう！**',
    `「${c.learned}」と 「${b.learned}」、ポンも わかった！ …たぶん！`,
    CHEERS[0],
    INVITES[0],
  ])
})

test('1問も教えていなければ、何も言わない', () => {
  expect(cheerOf('いち', [], 0)).toBeNull()
  expect(cheerOf('いち', [asked('3', 'x')], 0)).toBeNull()
})

test('問題の行が届いていない時と、もう無い種類の時は、名前を言わずにほめる', () => {
  for (const rows of [[praise], [asked('3', 'mukashi'), praise], [asked('zz', 'x'), praise]])
    expect(cheerOf('いち', rows, 0)?.split('\n')).toEqual([
      '**いちせんせい、きのうは 1もん おしえてくれて ありがとう！**',
      CHEERS[0],
      INVITES[0],
    ])
})

test('名前の中の「」は、外と重ならない', () => {
  for (const { id, skills } of Object.values(COURSES))
    for (const { id: skill } of skills)
      expect(cheerOf('いち', [asked(id, skill), praise], 0)).not.toMatch(/「[^」]*「|」[^「]*」/)
})

test('同じ文は続かない。習っていない漢字と、遊ばなかった日のことを入れない', () => {
  expect(new Set([...CHEERS, ...INVITES]).size).toBe(CHEERS.length + INVITES.length)
  // 長さがそろうと、いつも同じ組み合わせになる
  const seen = Array.from({ length: CHEERS.length * INVITES.length }, (_, turn) => cheerOf('いち', [praise], turn))
  expect(new Set(seen).size).toBe(seen.length)
  for (const line of [...CHEERS, ...INVITES]) {
    expectKnownKanji(line, 1)
    expectSpeakable(line)
    expect(line).not.toMatch(/あそばな|こなかった|サボ|れんぞく/)
  }
})
