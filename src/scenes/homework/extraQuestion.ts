// 「ポンが もう1問といたよ」の問題と、おうちの人に見せる答え
import type { SheetChoice } from '../../game/homework'
import { THING_NAMES, type ThingName } from '../../game/lines'
import { COURSES } from '../../lessons'
import { pick } from '../../lessons/random'
import { plain } from '../../lessons/rich'
import type { Question, Rich } from '../../lessons/types'

export type ExtraQuestion = { thing: ThingName; question: Question }

/** 英文から、声の切れ目の印を外す */
export const spelled = (english: string) => english.replace(/[‹›]/g, '').replace(/\|/g, ' ')

const sameAs = (question: Question, story: Rich, english: string | undefined) => {
  // 筆算は数しか持たないので、比べる話が無い
  if (question.form === 'column') return false
  return (question.listening?.english ?? plain(question.story)) === (english ?? plain(story))
}

export function extraQuestionFor({ k, c, v }: SheetChoice): ExtraQuestion {
  const course = COURSES[c]
  // 長い文章の問題は紙に2つ入らないので、コースの最初の種類に替える
  const long = v.question.form === 'thinking' && v.question.figure?.type === 'passage'
  const skill = long
    ? course.skills[0]
    : Object.values(COURSES)
        .flatMap(({ skills }) => skills)
        .find(({ id }) => id === k)
  if (!skill) throw new Error(`教えることが無い: ${k}`)
  const english = v.question.form === 'thinking' ? v.question.listening?.english : undefined
  const thing = pick(THING_NAMES)
  let question = skill.make(thing)
  for (let i = 0; i < 50 && sameAs(question, v.story, english); i++) question = skill.make(thing)
  return { thing, question }
}

/** 丸つけの答え */
export function answerText(question: Question): string {
  if (question.form === 'column')
    return `正しい答えは ${question.good
      .map(({ digit }) => digit)
      .toReversed()
      .join('')}`
  const { good, pon, wrongAt, layout, listening } = question
  const right = good[wrongAt]
  const wrong = pon[wrongAt]
  if (!right || !wrong) throw new Error('まちがえた行が無い')
  if (layout !== 'rows') return `「${plain(wrong.text)}」を「${plain(right.text)}」に直します`
  const differing = good.filter((line, i) => plain(line.text) !== plain(pon[i]?.text ?? '')).length
  const from = listening && differing < 2 ? '' : 'から'
  return `${wrongAt + 1}番${from}がまちがいで、正しくは「${listening ? spelled(right.voice) : plain(right.text)}」`
}
