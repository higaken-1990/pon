// 英語を聞く問題の形。流れる英語はいつも正しく、まちがうのはポンのメモだけ。‹ › の中だけを英語の声で読み、| は声の切れ目
import { int, pick, take } from '../random'
import type { Line, Rich, ThinkingQuestion } from '../types'
import type { Word } from './words'

type ListeningParts = {
  story: string
  english: string
  focus: string
  word: string
  opening: string
  oops: string
  reason: string
  good: readonly Line[]
  pon: readonly Line[]
  wrongAt: number
  /** 前の全部の行を合わせて、最後の行を考える */
  joined?: boolean
  /** 正しい答えとポンの答えのほかの、2つの選択肢 */
  otherChoices: readonly Rich[]
}

export function listeningQuestion(parts: ListeningParts): ThinkingQuestion {
  const { story, english, focus, word, opening, oops, reason, good, pon, wrongAt, otherChoices } = parts
  const correct = good[wrongAt]
  const mistaken = pon[wrongAt]
  if (!correct || !mistaken) throw new Error(`まちがえる行が無い: ${english}`)
  const spoken = focus
    .split('|')
    .map((sentence) => `‹${sentence}›`)
    .join(' ')
  return {
    form: 'thinking',
    layout: 'rows',
    story,
    good,
    pon,
    ...(parts.joined && {
      chained: true,
      arrange: [good.slice(0, -1).map((_, index) => index), [good.length - 1]],
    }),
    wrongAt,
    choices: [correct.text, mistaken.text, ...otherChoices],
    hint: `もう いちど 聞いて。${spoken}`,
    oops,
    reason,
    listening: { english, focus, word, opening },
  }
}

/** メモの1行。聞き取ることと、その言葉 */
export type Slot = {
  label: string
  correct: Word
  words: readonly Word[]
  /** その行だけの英語。無ければ全部を言い直す */
  focus?: string
}

type MemoParts = {
  english: string
  slots: readonly Slot[]
  story: string
  opening: string
  oops: (mistaken: Word, wrongAt: number) => string
  reason?: (correct: Word, mistaken: Word) => string
}

const memoLine = (label: string, word: Word): Line => ({
  text: [{ type: 'label', text: label }, ...word.memo],
  voice: word.japanese,
})

/** 聞いたことをメモする問題。どれか1行を、ポンが聞きまちがえる */
export function memoQuestion({ english, slots, story, opening, oops, reason }: MemoParts): ThinkingQuestion {
  const wrongAt = int(0, slots.length - 1)
  const slot = slots[wrongAt]
  if (!slot) throw new Error(`聞き取ることが無い: ${english}`)
  const { label, correct, words } = slot
  // 同じ表から出たほかの行の言葉は、まちがいの候補にしない
  const rest = words.filter(
    (word) =>
      word.english !== correct.english &&
      !slots.some((other) => other.words === words && other.correct.english === word.english),
  )
  const similar = rest.filter((word) => correct.near.includes(word.english))
  const mistaken = similar.length ? pick(similar) : pick(rest)
  return listeningQuestion({
    story,
    english,
    focus: slot.focus ?? english,
    word: correct.english,
    opening,
    oops: oops(mistaken, wrongAt),
    reason: reason
      ? reason(correct, mistaken)
      : `‹${correct.english}› は ${correct.japanese}、‹${mistaken.english}› は ${mistaken.japanese} だよ`,
    good: slots.map((each) => memoLine(each.label, each.correct)),
    pon: slots.map((each, index) => memoLine(each.label, index === wrongAt ? mistaken : each.correct)),
    wrongAt,
    otherChoices: take(
      rest.filter((word) => word !== mistaken),
      2,
    ).map((word) => memoLine(label, word).text),
  })
}
