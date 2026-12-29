// なぞなぞ。ヒントのうち1つを聞きまちがえると、答えも変わる
import { pick } from '../random'
import type { Line, ThinkingQuestion } from '../types'
import { listeningQuestion } from './listening'

type Heard = { english: string; japanese: string }
type Mishearing = {
  /** ポンが聞きまちがえた言葉 */
  pon: Heard
  others: readonly [Heard, Heard]
  /** 答えの決め手になる、正しい言葉 */
  word: string
}
type Clue = { sentence: string; label: string; meaning: string; mishearing?: Mishearing }
type Answer = { emoji: string; name: string }
type Riddle = { clues: readonly Clue[]; answer: Answer; ponAnswer: Answer }

const heard = (english: string, japanese: string): Heard => ({ english, japanese })
const clue = (sentence: string, label: string, meaning: string, mishearing?: Mishearing): Clue =>
  mishearing ? { sentence, label, meaning, mishearing } : { sentence, label, meaning }
const answer = (emoji: string, name: string): Answer => ({ emoji, name })

const RIDDLES: readonly Riddle[] = [
  {
    clues: [
      clue("It's a fruit.", 'なかま', 'くだもの'),
      clue("It's small.", '大きさ', '小さい'),
      clue("It's red.", '色', '赤', {
        pon: heard('purple', 'むらさき'),
        others: [heard('black', '黒'), heard('white', '白')],
        word: 'red',
      }),
    ],
    answer: answer('🍓', 'いちご'),
    ponAnswer: answer('🍇', 'ぶどう'),
  },
  {
    clues: [
      clue("It's a fruit.", 'なかま', 'くだもの'),
      clue("It's yellow.", '色', '黄色'),
      clue("It's long.", '形', '長い', {
        pon: heard('small', '小さい'),
        others: [heard('big', '大きい'), heard('square', '四角い')],
        word: 'long',
      }),
    ],
    answer: answer('🍌', 'バナナ'),
    ponAnswer: answer('🍋', 'レモン'),
  },
  {
    clues: [
      clue("It's an animal.", 'なかま', '動物'),
      clue('It has a long nose.', '長い ところ', '鼻', {
        pon: heard('ears', '耳'),
        others: [heard('legs', '足'), heard('tail', 'しっぽ')],
        word: 'nose',
      }),
    ],
    answer: answer('🐘', 'ゾウ'),
    ponAnswer: answer('🐰', 'ウサギ'),
  },
  {
    clues: [
      clue("It's an animal.", 'なかま', '動物'),
      clue("It's big.", '大きさ', '大きい'),
      clue("It's black and white.", '色', '黒と 白', {
        pon: heard('black and orange', '黒と オレンジ色'),
        others: [heard('black and pink', '黒と ピンク'), heard('blue and white', '青と 白')],
        word: 'black and white',
      }),
    ],
    answer: answer('🐼', 'パンダ'),
    ponAnswer: answer('🐯', 'トラ'),
  },
  {
    clues: [
      clue("It's an animal.", 'なかま', '動物'),
      clue('It has long ears.', '長い ところ', '耳', {
        pon: heard('legs', '足'),
        others: [heard('eyes', '目'), heard('arms', '手')],
        word: 'ears',
      }),
    ],
    answer: answer('🐰', 'ウサギ'),
    ponAnswer: answer('🦩', 'フラミンゴ'),
  },
  {
    clues: [
      clue("It's a vegetable.", 'なかま', '野さい'),
      clue("It's orange.", '色', 'オレンジ色', {
        pon: heard('green', 'みどり'),
        others: [heard('white', '白'), heard('blue', '青')],
        word: 'orange',
      }),
      clue("It's long.", '形', '長い'),
    ],
    answer: answer('🥕', 'にんじん'),
    ponAnswer: answer('🥒', 'きゅうり'),
  },
  {
    clues: [
      clue("It's a vegetable.", 'なかま', '野さい'),
      clue("It's round.", '形', '丸い'),
      clue("It's brown.", '色', '茶色', {
        pon: heard('green', 'みどり'),
        others: [heard('black', '黒'), heard('blue', '青')],
        word: 'brown',
      }),
    ],
    answer: answer('🧅', 'たまねぎ'),
    ponAnswer: answer('🥬', 'キャベツ'),
  },
  {
    clues: [
      clue("It's red.", '色', '赤'),
      clue("It's a fruit.", 'なかま', 'くだもの', {
        pon: heard('flower', '花'),
        others: [heard('fish', '魚'), heard('bird', '鳥')],
        word: 'fruit',
      }),
    ],
    answer: answer('🍎', 'りんご'),
    ponAnswer: answer('🌹', 'バラ'),
  },
]

const clueLine = (label: string, meaning: string): Line => ({
  text: [{ type: 'label', text: label }, meaning],
  voice: meaning,
})

const answerLine = ({ emoji, name }: Answer): Line => ({
  text: [{ type: 'label', text: '答え' }, { type: 'emoji', char: emoji }, name],
  voice: `答えは ${name}`,
})

export function riddleQuestion(): ThinkingQuestion {
  const riddle = pick(RIDDLES)
  const wrongAt = riddle.clues.findIndex((each) => each.mishearing)
  const target = riddle.clues[wrongAt]
  if (!target?.mishearing) throw new Error('聞きまちがえるヒントが無い')
  const { pon, others, word } = target.mishearing
  return listeningQuestion({
    story: 'えいごの なぞなぞだよ。ヒントを よく 聞いてね。',
    english: `${riddle.clues.map((each) => each.sentence).join('|')}|What's this?`,
    focus: target.sentence,
    word,
    opening: '答えを 言ったら、ブブーって 言われた！',
    oops: `「${riddle.ponAnswer.name}！」って 答えたら、ブブーって 言われた！`,
    reason: `‹${word}› は ${target.meaning}、‹${pon.english}› は ${pon.japanese} だよ`,
    good: [...riddle.clues.map((each) => clueLine(each.label, each.meaning)), answerLine(riddle.answer)],
    pon: [
      ...riddle.clues.map((each, index) => clueLine(each.label, index === wrongAt ? pon.japanese : each.meaning)),
      answerLine(riddle.ponAnswer),
    ],
    joined: true,
    wrongAt,
    otherChoices: others.map((other) => clueLine(target.label, other.japanese).text),
  })
}
