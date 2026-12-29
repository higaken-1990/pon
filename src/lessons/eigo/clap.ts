// 手をたたく数。英語の音のまとまりと、日本語（カタカナ）の拍
import { int, pick, take } from '../random'
import type { Line, ThinkingQuestion } from '../types'
import { listeningQuestion } from './listening'

type Beat = {
  english: string
  japanese: string
  emoji: string
  englishClaps: number
  japaneseClaps: number
}

const beat = (english: string, japanese: string, emoji: string, englishClaps: number, japaneseClaps: number): Beat => ({
  english,
  japanese,
  emoji,
  englishClaps,
  japaneseClaps,
})

const BEATS: readonly Beat[] = [
  beat('milk', 'ミルク', '🥛', 1, 3),
  beat('cake', 'ケーキ', '🍰', 1, 3),
  beat('ball', 'ボール', '⚽', 1, 3),
  beat('dog', 'ドッグ', '🐶', 1, 3),
  beat('lemon', 'レモン', '🍋', 2, 3),
  beat('melon', 'メロン', '🍈', 2, 3),
  beat('salad', 'サラダ', '🥗', 2, 3),
  beat('panda', 'パンダ', '🐼', 2, 3),
  beat('apple', 'アップル', '🍎', 2, 4),
  beat('soccer', 'サッカー', '⚽', 2, 4),
  beat('hamburger', 'ハンバーガー', '🍔', 3, 6),
  beat('strawberry', 'ストロベリー', '🍓', 3, 6),
  beat('banana', 'バナナ', '🍌', 3, 3),
  beat('tomato', 'トマト', '🍅', 3, 3),
]

const clapLine = ({ japanese, emoji }: Beat, claps: number): Line => ({
  text: [{ type: 'label', text: japanese }, { type: 'emoji', char: emoji }, `👏 ${claps}回`],
  voice: `${japanese}は ${claps}回`,
})

export function clapQuestion(): ThinkingQuestion {
  // 日本語と英語で数がちがう言葉でないと、まちがえられない
  const target = pick(BEATS.filter((each) => each.englishClaps !== each.japaneseClaps))
  const beats = [
    target,
    ...take(
      BEATS.filter((each) => each !== target),
      2,
    ),
  ]
  const wrongAt = int(0, 2)
  const displaced = beats[wrongAt]
  if (!displaced) throw new Error('言葉が足りない')
  beats[wrongAt] = target
  beats[0] = displaced
  const { english, japanese, englishClaps, japaneseClaps } = target
  return listeningQuestion({
    story: 'えいごを 聞いて、音の まとまりの 数だけ 手を たたくよ。',
    english: beats.map((each) => each.english).join('|'),
    focus: english,
    word: english,
    opening: '手を たたく 数が、ポンだけ みんなと ちがう！',
    oops: `${japanese}で ${japaneseClaps}回 たたいたら、ポンだけ あまっちゃった！`,
    reason: `日本語の「${japanese}」は ${japaneseClaps}回、えいごの ‹${english}› は ${englishClaps}回だよ`,
    good: beats.map((each) => clapLine(each, each.englishClaps)),
    pon: beats.map((each, index) => clapLine(each, index === wrongAt ? each.japaneseClaps : each.englishClaps)),
    wrongAt,
    otherChoices: [1, 2, 3, 4, 5]
      .filter((claps) => claps !== englishClaps && claps !== japaneseClaps)
      .slice(0, 2)
      .map((claps) => clapLine(target, claps).text),
  })
}
