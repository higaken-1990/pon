// 子どもに見せる文と、声に出す文の決まり
import { describe, test } from 'vitest'
import { seeded } from '../../../test/seeded'
import { LINES } from '../../game/lines'
import { expectFits, expectKnownKanji, expectSpeakable } from '../../../test/rules'
import { plain } from '../rich'
import type { Question } from '../types'
import { sansu1, sansu3 } from '.'

const SEEDS = 2000
// いちばん長い品物の名前
const THING = 'アヒルまんじゅう'

function textsOf(question: Question) {
  if (question.form === 'column') {
    return { spoken: [...question.good, ...question.pon].map((digit) => digit.voice), shown: [] }
  }
  const lines = [...question.good, ...question.pon]
  return {
    spoken: [...lines.map((line) => line.voice), question.hint, question.oops, plain(question.story)],
    shown: [question.story, question.hint, question.oops, ...question.choices, ...lines.map((line) => line.text)],
  }
}

const afterOops = [...LINES.excuse, ...LINES.help]

function expectQuestionFits(question: Question) {
  if (question.form === 'column') return
  for (const choice of question.choices) expectFits('選択肢', choice)
  expectFits('せりふ', `うーん、ちがうかも。 ${question.hint}`)
  for (const line of afterOops) expectFits('せりふ', `${question.oops} ${line}`)
  expectFits('問題', question.story)
  for (const line of [...question.good, ...question.pon]) expectFits('考え', line.text)
}

describe.each([sansu1, sansu3])('$name', (course) => {
  test.each(course.skills)('$id', ({ teaching, make }) => {
    const { reason, jokes, learned } = teaching
    const taught = [reason, learned, ...jokes.flatMap((joke) => [joke.say, joke.reply])]
    for (const text of taught) expectSpeakable(text)
    for (const text of [reason, ...jokes.map((joke) => joke.say)]) expectFits('わけ', text)
    for (const joke of jokes) expectFits('せりふ', joke.reply)

    // 同じ文は一度だけ確かめる
    const spoken = new Set<string>()
    const shown = new Set<string>(course.grade === 1 ? taught : [])
    const fitted = new Set<string>()
    for (let seed = 0; seed < SEEDS; seed++) {
      const question = seeded(seed, () => make(THING))
      const texts = textsOf(question)
      for (const text of texts.spoken) spoken.add(text)
      if (course.grade === 1) for (const text of texts.shown) shown.add(plain(text))
      const key = JSON.stringify(question)
      if (!fitted.has(key)) expectQuestionFits(question)
      fitted.add(key)
    }
    for (const text of spoken) expectSpeakable(text)
    for (const text of shown) expectKnownKanji(text, 1)
  })
})
