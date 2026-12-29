// 聞いた言葉を、そのままメモする問題
// 始まりの言葉（opening）で何を聞きまちがえたかまで言うと、英語を聞かなくても当たるので、ぼかす
import { pick, take } from '../random'
import { memoQuestion, type Slot } from './listening'
import {
  BODY_PARTS,
  COLORS,
  COUNTS,
  FEW_COUNTS,
  FOODS,
  LETTERS,
  MOODS,
  NAMES,
  SHAPES,
  SPORTS,
  type Word,
} from './words'

const capitalize = (sentence: string) => sentence.charAt(0).toUpperCase() + sentence.slice(1)

export function orderQuestion() {
  const count = pick(COUNTS)
  const food = pick(FOODS)
  return memoQuestion({
    english: capitalize(`${count.english} ${food.english}, please.`),
    slots: [
      { label: 'いくつ', correct: count, words: COUNTS },
      { label: '何を', correct: food, words: FOODS },
    ],
    story: '外国から 来た お客さんの 注文だよ。何を いくつ ほしいのかな？',
    opening: 'お客さんが、とどいた ものを 見て 首を ふってる！',
    oops: (mistaken, wrongAt) =>
      `${wrongAt ? `${mistaken.japanese}を` : `${food.japanese}を ${mistaken.japanese}`} 出したら、お客さんが 首を ふってる！`,
  })
}

export function favoriteQuestion() {
  const color = pick(COLORS)
  const sport = pick(SPORTS)
  const aboutColor = `I like ${color.english}.`
  const aboutSport = `I like ${sport.english}.`
  return memoQuestion({
    english: `${aboutColor}|${aboutSport}`,
    slots: [
      { label: 'すきな 色', correct: color, words: COLORS, focus: aboutColor },
      { label: 'すきな スポーツ', correct: sport, words: SPORTS, focus: aboutSport },
    ],
    story: '新しい 友だちの じこしょうかいだよ。すきな ものは 何かな？',
    opening: 'プレゼントを わたしたら、友だちが きょとんと してる！',
    oops: (mistaken) => `プレゼントを ${mistaken.japanese}に したら、友だちが きょとんと してる！`,
  })
}

export function greetingQuestion() {
  const name = pick(NAMES)
  const mood = pick(MOODS)
  const aboutName = `I'm ${name.english}.`
  const aboutMood = `I'm ${mood.english}.`
  return memoQuestion({
    english: `Hello!|${aboutName}|${aboutMood}`,
    slots: [
      { label: '名前', correct: name, words: NAMES, focus: aboutName },
      { label: 'ようす', correct: mood, words: MOODS, focus: aboutMood },
    ],
    story: 'はじめて 会った 子が、あいさつを してくれたよ。',
    opening: 'へんじを したら、ふしぎそうな 顔を された！',
    oops: (mistaken, wrongAt) =>
      wrongAt
        ? `「${mistaken.japanese}んだね！」って 言ったら、ふしぎそうな 顔を された！`
        : `「${mistaken.japanese}！」って よんだら、ちがう 子が ふりむいた！`,
  })
}

/** 聞いた順がそのまま行になる言葉 */
const inOrder = (
  chosen: readonly Word[],
  words: readonly Word[],
  label: (place: number) => string,
  focus: (word: Word) => string,
): Slot[] => chosen.map((correct, index) => ({ label: label(index + 1), correct, words, focus: focus(correct) }))

export function alphabetQuestion() {
  const letters = take(LETTERS, 3)
  return memoQuestion({
    english: `${letters.map((letter) => letter.english).join('|')}|Please.`,
    slots: inOrder(
      letters,
      LETTERS,
      (place) => `${place}まい目`,
      (letter) => letter.english,
    ),
    story: 'アルファベットの カードを じゅん番に わたす お店だよ。',
    opening: 'カードを わたしたら、「それじゃ ない」って！',
    oops: (mistaken) => `‹${mistaken.english}› の カードを わたしたら、「それじゃ ない」って！`,
    reason: (correct, mistaken) => `‹${correct.english}› と ‹${mistaken.english}› は、名前の 音が ちがう 字だよ`,
  })
}

export function stickerQuestion() {
  const count = pick(FEW_COUNTS)
  const color = pick(COLORS)
  const shape = pick(SHAPES)
  return memoQuestion({
    english: capitalize(`${count.english} ${color.english} ${shape.english}, please.`),
    slots: [
      { label: 'いくつ', correct: count, words: FEW_COUNTS },
      { label: '色', correct: color, words: COLORS },
      { label: '形', correct: shape, words: SHAPES },
    ],
    story: 'カードに はる シールの 注文だよ。どんな シールかな？',
    opening: 'シールを はったら、「ちがうよ」って 言われた！',
    oops: (mistaken, wrongAt) =>
      `${wrongAt ? `${mistaken.japanese}の シールを` : `シールを ${mistaken.japanese}`} はったら、「ちがうよ」って 言われた！`,
  })
}

export function touchQuestion() {
  const parts = take(BODY_PARTS, 2)
  const touch = (part: Word) => `Touch your ${part.english}.`
  return memoQuestion({
    english: parts.map(touch).join('|'),
    slots: inOrder(parts, BODY_PARTS, (place) => `${place}番目`, touch),
    story: '先生が えいごで 言った ところを、じゅん番に さわる ゲームだよ。',
    opening: 'ポンだけ ちがう ところを さわってる！',
    oops: (mistaken) => `ポンだけ ${mistaken.japanese}を さわってる！ みんなが わらってる！`,
  })
}
