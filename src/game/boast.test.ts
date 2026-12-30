import { describe, expect, test } from 'vitest'
import { expectKnownKanji, expectSpeakable } from '../../test/rules'
import { COURSES } from '../lessons'
import { boastOf } from './boast'
import { FORMS, NEW_FORM_IDS, newProgress, OLD_FORM_IDS } from './growth'
import { newSaveData, type HomeworkEntry, type SaveData } from './save'

const v: NonNullable<HomeworkEntry['v']> = {
  thing: 'ドーナツ',
  story: '',
  reason: '',
  question: { form: 'column', operator: '＋', a: 1, b: 1, answer: 2, good: [], pon: [] },
}
const entry = (k: string, c: HomeworkEntry['c'] = '3', r = 0): HomeworkEntry => ({ k, c, r, v })
/** helped は、きのうまでも入れた全部の数 */
function played(entries: HomeworkEntry[], date = '2026-12-29', helped = entries.length): SaveData {
  const fresh = newSaveData()
  return {
    ...fresh,
    courses: { ...fresh.courses, '3': { ...newProgress(), helped } },
    log: { date, startedAt: 0, playedMs: 0, entries },
  }
}
/** 日替わりの文を全部集める */
const bodies = (entries: HomeworkEntry[]) => [
  ...new Set(Array.from({ length: 8 }, (_, day) => boastOf(played(entries, `2026-12-${20 + day}`), null)?.body ?? '')),
]
const [first, second, third] = COURSES['3'].skills
if (!first || !second || !third) throw new Error('種類が足りない')

test('教えていなければ、何も言わない', () => {
  expect(boastOf(newSaveData(), null)).toBeNull()
  expect(boastOf(played([]), null)).toBeNull()
})

test('教えた数と、いままでの全部の数を言う。同じ数なら1度だけ', () => {
  const two = [entry(first.id), entry(second.id)]
  expect(boastOf(played(two), null)?.title).toBe('きのう、ポンに 2もん おしえた！')
  expect(boastOf(played(two, '2026-12-29', 120), null)?.body).toMatch(/ いままでに ぜんぶで 120もん！$/)
  expect(boastOf(played(two), null)?.body).not.toContain('ぜんぶで')
})

describe('日替わりの文', () => {
  test('教えたことの名前は、新しい方から2つ。同じ名前は1度だけ', () => {
    const [body] = bodies([entry(first.id), entry(second.id), entry(third.id), entry(third.id)]).filter((text) =>
      text.includes('りっぱな'),
    )
    const [a, b] = [third, second].map(({ teaching }) => teaching.learned)
    expect(body).toBe(`「${a}」と 「${b}」を おしえられる、りっぱな せんせいだ！`)
  })
  test('考えなおした日だけ、なおしたことをほめる', () => {
    expect(bodies([entry(first.id)]).join()).not.toContain('まちがえて')
    expect(bodies([entry(first.id), entry(second.id, '3', 1)]).join()).toContain('じぶんで なおした')
    expect(bodies([entry(first.id)])).toHaveLength(3)
  })
  test('ポンが正しい問題で、ちがう所を囲んだだけの日は、なおしたと言わない', () => {
    const { v: _, ...unfixed } = entry(first.id, '3', 1)
    expect(bodies([unfixed]).join()).not.toContain('なおした')
  })
  test('名前の中の「」は、外と重ならない', () => {
    for (const { id, skills } of Object.values(COURSES))
      for (const { id: skill } of skills)
        for (const body of bodies([entry(skill, id)])) expect(body).not.toMatch(/「[^」]*「|」[^「]*」/)
  })
  test('もう無い種類を教えた日も、文になる', () => {
    expect(bodies([entry('mukashi')])).toHaveLength(2)
    expect(bodies([entry('mukashi')]).join()).not.toContain('「')
  })
})

test('姿が変わった日は、それを言う。負けた時と前の育ち方の姿は言わない', () => {
  const says = (form: (typeof NEW_FORM_IDS)[number]) => boastOf(played([entry(first.id)]), form)?.body
  expect(says('kado')).toBe('せんせいの おかげで、「かどまるポン」が うまれた！')
  expect(says('hanamaru')).toBe('せんせいの おかげで、「はなまるポン」が うまれた！')
  expect(says('ami')).toBe('せんせいの おかげで、「あみまちがいポン」に そだった！')
  expect(says('tebukuro')).toBe('せんせいの おかげで、「てぶくろポン」に そだった！')
  expect(says('amiryu')).toBe('まちがいの おやだまに かって、「あみりゅう」に そだった！')
  for (const form of ['shirohata', ...OLD_FORM_IDS] as const)
    expect(boastOf(played([entry(first.id)]), form)?.body).not.toContain(FORMS[form].name)
})

test('どの文も、1年生の漢字だけで、記号が混ざらない', () => {
  const one = COURSES['1'].skills[0]
  if (!one) throw new Error('種類が無い')
  const texts = [
    ...bodies([entry(one.id, '1', 1)]),
    ...NEW_FORM_IDS.map((form) => boastOf(played([entry(one.id, '1')], '2026-12-29', 50), form)?.body ?? ''),
  ]
  for (const text of texts) {
    expectKnownKanji(text, 1)
    expectSpeakable(text)
  }
})
