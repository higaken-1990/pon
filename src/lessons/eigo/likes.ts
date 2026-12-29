// すきか、すきじゃないかを聞きとる問題
import { int, take } from '../random'
import type { Line, ThinkingQuestion } from '../types'
import { listeningQuestion } from './listening'
import { FOODS, type Word } from './words'

type Opinion = { food: Word; likes: boolean }

const opinionLine = ({ food, likes }: Opinion): Line => {
  const meaning = likes ? 'すき' : 'すきじゃ ない'
  return {
    text: [{ type: 'label', text: meaning }, likes ? '⭕ ' : '❌ ', ...food.memo],
    voice: `${food.japanese}は ${meaning}`,
  }
}

const sentence = ({ food, likes }: Opinion) => `I ${likes ? 'like' : "don't like"} ${food.english}.`

export function likesQuestion(): ThinkingQuestion {
  const [liked, disliked, other] = take(FOODS, 3)
  if (!liked || !disliked || !other) throw new Error('食べ物が足りない')
  const opinions: Opinion[] = [
    { food: liked, likes: true },
    { food: disliked, likes: false },
  ]
  if (int(0, 1)) opinions.reverse()
  const wrongAt = int(0, 1)
  const target = opinions[wrongAt]
  if (!target) throw new Error('まちがえる文が無い')
  const { food, likes } = target
  return listeningQuestion({
    story: 'お友だちが おひるごはんに 来るよ。すきな ものと、すきじゃ ない ものを 聞いたよ。',
    english: opinions.map(sentence).join('|'),
    focus: sentence(target),
    word: sentence(target),
    opening: 'おひるごはんを 見て、友だちが こまってる！',
    oops: likes
      ? `${food.japanese}を かくしたら、友だちが がっかりしてる！`
      : `${food.japanese}を 山もりに したら、友だちが なきそう！`,
    reason: "‹like› は すき、‹don't like› は すきじゃ ないよ",
    good: opinions.map(opinionLine),
    pon: opinions.map((opinion, index) =>
      opinionLine(index === wrongAt ? { ...opinion, likes: !opinion.likes } : opinion),
    ),
    wrongAt,
    otherChoices: [likes, !likes].map((choice) => opinionLine({ food: other, likes: choice }).text),
  })
}
