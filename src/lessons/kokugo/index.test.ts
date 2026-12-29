import { describe, expect, test } from 'vitest'
import { expectSameTeaching, fromOld, oldGame, oldLogic, toOld } from '../../../test/old'
import { seeded } from '../../../test/seeded'
import { LINES } from '../../game/lines'
import { expectFits, expectKnownKanji, expectSpeakable, KANJI } from '../../../test/rules'
import { plain } from '../rich'
import type { Question, Rich, ThinkingQuestion } from '../types'
import { BANK1 } from './bank1'
import { BANK3 } from './bank3'
import { kokugo1, kokugo3 } from './index'
import { toQuestion } from './notation'

const courses = [
  { course: kokugo1, bank: BANK1 },
  { course: kokugo3, bank: BANK3 },
]
const all = courses.flatMap(({ course, bank }) =>
  bank.map((skill) => ({
    ...skill,
    grade: course.grade,
    questions: skill.entries.map((entry) => toQuestion(entry, skill.id)),
  })),
)
const thinking = (question: Question): ThinkingQuestion => {
  if (question.form !== 'thinking') throw new Error('国語は考えの問題だけ')
  return question
}
const passageOf = (question: ThinkingQuestion) => (question.figure?.type === 'passage' ? [question.figure.text] : [])
const linesOf = (question: ThinkingQuestion) => [...question.good, ...question.pon]
const allTexts = (question: ThinkingQuestion): Rich[] => [
  question.story,
  question.hint,
  question.oops,
  question.reason ?? '',
  ...passageOf(question),
  ...question.choices,
  ...linesOf(question).flatMap((line) => [line.text, line.voice]),
]

test('前の版と同じコースと種類が、同じ順にある', () => {
  for (const { course } of courses) {
    const { name, sub, first, g } = oldGame.COURSE[course.id]
    const ids = Object.keys(oldGame.TEACH).filter((id) => oldGame.TEACH[id].g === course.id)
    expect(course).toMatchObject({ subject: 'kokugo', grade: g, name, description: sub })
    expect(course.skills.map((skill) => skill.id)).toEqual(ids)
    expect(course.skills[0]?.id).toBe(first)
  }
  expect(all.map((skill) => skill.id).sort()).toEqual(Object.keys(oldLogic.BANK).sort())
})

test('186問すべてが、前の版と同じ', () => {
  let count = 0
  for (const { id, questions } of all) {
    expect(questions.length).toBe(oldLogic.BANK[id].length)
    questions.forEach((question, i) => {
      expect(toOld(question), `${id} ${i}`).toEqual(fromOld(oldLogic.koku(oldLogic.BANK[id][i], id)))
      count++
    })
  }
  expect(count).toBe(186)
})

describe.each(courses)('$course.id の出し方', ({ course, bank }) => {
  test.each(bank.map((skill, i) => ({ id: skill.id, i, entries: skill.entries, flow: skill.flow })))(
    '$id は全部出しきるまで同じ問題を出さない',
    ({ id, i, entries, flow }) => {
      const skill = course.skills[i]
      if (!skill) throw new Error(`${id} が無い`)
      expectSameTeaching(skill)
      const everything = entries.map((entry) => JSON.stringify(toQuestion(entry, id, flow))).sort()
      seeded(i, () => {
        let previous = ''
        for (let round = 0; round < 3; round++) {
          const dealt = entries.map(() => JSON.stringify(skill.make('ドーナツ')))
          expect(dealt[0]).not.toBe(previous)
          expect([...dealt].sort()).toEqual(everything)
          previous = dealt.at(-1) ?? ''
        }
      })
    },
  )
})

describe.each(all)('$id の問題の形', ({ id, grade, teaching, entries, questions }) => {
  test('5問以上で、同じ問題文が無い', () => {
    expect(entries.length).toBeGreaterThanOrEqual(5)
    expect(new Set(entries.map((entry) => entry.text)).size).toBe(entries.length)
  })

  test('まちがいは wrongAt から始まり、4つの選択肢にポンの答えと正しい答えがある', () => {
    for (const question of questions) {
      const { good, pon, wrongAt, choices, story } = question
      expect(good.length).toBe(pon.length)
      expect(good.findIndex((line, i) => line.text !== pon[i]?.text)).toBe(wrongAt)
      expect(new Set(choices).size).toBe(4)
      expect(choices[0]).toBe(pon[wrongAt]?.text)
      expect(choices[1]).toBe(good[wrongAt]?.text)
      expect(
        plain(story)
          .match(/[^。？]+[。？]*/g)
          ?.join(''),
      ).toBe(story)
    }
  })

  test('漢字はその学年までで、書き方の印が残らない', () => {
    for (const text of [teaching.reason, teaching.learned, ...teaching.jokes.flatMap((j) => [j.say, j.reply])]) {
      expectKnownKanji(text, grade)
      expectSpeakable(text)
    }
    for (const text of questions.flatMap(allTexts)) {
      expectKnownKanji(text, grade)
      expect(plain(text)).not.toMatch(/[{}|~＞]|undefined/)
    }
  })

  test('声が読めない字が無い', () => {
    for (const question of questions) {
      const texts = [
        question.oops,
        question.hint,
        plain(question.story),
        question.reason ?? '',
        ...passageOf(question),
        ...(question.layout === 'equation' ? [] : question.choices.map(plain)),
        ...linesOf(question).map((line) => line.voice),
      ]
      // ローマ字の字そのものは、かぎかっこで示して英字のまま読ませる
      for (const text of texts) expectSpeakable(id === 'romaji' ? text.replace(/「[a-z]」/g, '') : text)
    }
  })

  test('画面の枠に入る長さ', () => {
    expectFits('わけ', teaching.reason)
    for (const joke of teaching.jokes) {
      expectFits('わけ', joke.say)
      expectFits('せりふ', joke.reply)
    }
    const endings = [...LINES.excuse, ...LINES.help]
    for (const question of questions) {
      for (const choice of question.choices) expectFits('選択肢', choice)
      if (question.reason !== undefined) expectFits('わけ', question.reason)
      expectFits('せりふ', `うーん、ちがうかも。 ${question.hint}`)
      for (const ending of endings) expectFits('せりふ', `${question.oops} ${ending}`)
      expectFits('問題', question.story)
      for (const text of passageOf(question)) {
        expectFits('文章', text)
        expect(text.length).toBeLessThanOrEqual(100)
      }
      if (question.layout === 'rows') for (const line of linesOf(question)) expectFits('考え', line.text)
    }
  })

  // 声の読みをほかの区切りに付けると、読んでいる所と声がずれる
  test('文を区切る問題は、区切りが短く、声がその区切りのもの', () => {
    // 漢字の読みを丸ごと当てる区切り。語尾が字と合わないので除く
    const wholeReading = ['二十分も', '木の葉が', '行く。']
    for (const question of questions.filter((q) => q.layout === 'sentence')) {
      for (const text of [...linesOf(question).map((line) => line.text), ...question.choices]) {
        expect(plain(text).length, plain(text)).toBeLessThanOrEqual(11)
      }
      for (const lines of [question.good, question.pon]) {
        lines.forEach((line, i) => {
          const text = plain(line.text)
          if (line.voice === text || wholeReading.includes(text)) return
          expect(i, `声がずれている ${text}→${line.voice}`).toBe(question.wrongAt)
        })
        for (const line of lines) {
          const text = plain(line.text)
          const ending = text.match(/[ぁ-ん]*(?=[。、]?$)/)?.[0] ?? ''
          if (line.voice !== text) expect(line.voice.endsWith(ending), `声がちがう ${text}→${line.voice}`).toBe(true)
        }
      }
    }
  })
})

// 国語じてんの順は、五十音じゅん（同じなら 清音→濁音→半濁音）で並べ直して確かめる
test('国語じてんの「先」「後」の答えが、五十音じゅんに合う', () => {
  const hiragana = (word: string) => word.replace(/[ァ-ン]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96))
  const marks = (c: string) => '\u3099\u309a'.indexOf(c.normalize('NFD')[1] ?? 'x') + 1
  const key = (word: string) => {
    const chars = [...hiragana(word)]
    return `${chars.map((c) => c.normalize('NFD')[0]).join('')}|${chars.map(marks).join('')}`
  }
  const quoted = (text: Rich | undefined) => plain(text ?? '').match(/「(.+)」/)?.[1]
  let count = 0
  for (const question of all.find((skill) => skill.id === 'jisho')?.questions.map(thinking) ?? []) {
    const story = plain(question.story)
    const listed = story.match(/^「([^」]+・[^」]+)」/)?.[1]
    if (listed === undefined) continue
    count++
    const words = listed.split('・').sort((a, b) => (key(a) < key(b) ? -1 : 1))
    expect(quoted(question.good.at(-1)?.text), story).toBe(words.at(/後に/.test(story) ? -1 : 0))
    expect(question.choices.map(quoted).sort()).toEqual([...words].sort())
  }
  expect(count).toBe(4)
})

test('漢字の表は、学年別漢字配当表の字数どおり', () => {
  expect([KANJI[1].length, KANJI[2].length, KANJI[3].length]).toEqual([80, 160, 200])
  expect(new Set(KANJI[1] + KANJI[2] + KANJI[3]).size).toBe(440)
})
