// 英語の問題に出る言葉の表。near は音がにている言葉で、ポンは先にこれと聞きまちがえる
import type { ColorName, RichPart, ShapeName } from '../types'

export type Word = {
  english: string
  /** 日本語の文の中で呼ぶ名前。アルファベットは英語の声で読むので ‹ › つき */
  japanese: string
  /** メモに書く形（絵と言葉） */
  memo: readonly RichPart[]
  near: readonly string[]
}

const word = (english: string, japanese: string, emoji?: string, near: readonly string[] = []): Word => ({
  english,
  japanese,
  memo: emoji ? [{ type: 'emoji', char: emoji }, japanese] : [japanese],
  near,
})

export const FOODS: readonly Word[] = [
  word('apples', 'りんご', '🍎', ['oranges']),
  word('strawberries', 'いちご', '🍓'),
  word('tomatoes', 'トマト', '🍅', ['potatoes']),
  word('potatoes', 'じゃがいも', '🥔', ['tomatoes']),
  word('bananas', 'バナナ', '🍌'),
  word('lemons', 'レモン', '🍋', ['melons']),
  word('melons', 'メロン', '🍈', ['lemons']),
  word('peaches', 'もも', '🍑'),
  word('oranges', 'オレンジ', '🍊', ['onions']),
  word('onions', 'たまねぎ', '🧅', ['oranges']),
  word('carrots', 'にんじん', '🥕'),
]

const color = (english: ColorName, japanese: string, near: readonly string[]): Word => ({
  english,
  japanese,
  memo: [{ type: 'swatch', color: english }, japanese],
  near,
})

export const COLORS: readonly Word[] = [
  color('red', '赤', ['green']),
  color('blue', '青', ['black', 'brown']),
  color('green', 'みどり', ['red']),
  color('yellow', '黄色', ['white']),
  color('pink', 'ピンク', ['purple']),
  color('black', '黒', ['blue', 'brown']),
  color('white', '白', ['yellow']),
  color('orange', 'オレンジ色', ['red']),
  color('purple', 'むらさき', ['pink']),
  color('brown', '茶色', ['black', 'blue']),
]

export const SPORTS: readonly Word[] = [
  word('soccer', 'サッカー', '⚽'),
  word('baseball', '野球', '⚾', ['basketball']),
  word('basketball', 'バスケットボール', '🏀', ['baseball', 'volleyball']),
  word('volleyball', 'バレーボール', '🏐', ['basketball']),
  word('tennis', 'テニス', '🎾'),
  word('swimming', '水泳', '🏊'),
]

export const NAMES: readonly Word[] = [
  word('Emma', 'エマさん', undefined, ['Anna']),
  word('Anna', 'アンナさん', undefined, ['Emma']),
  word('Ben', 'ベンさん', undefined, ['Jen']),
  word('Jen', 'ジェンさん', undefined, ['Ben']),
  word('Lucy', 'ルーシーさん', undefined, ['Lily']),
  word('Lily', 'リリーさん', undefined, ['Lucy']),
]

export const MOODS: readonly Word[] = [
  word('happy', 'うれしい', '😊', ['hungry']),
  word('hungry', 'おなかが すいた', '🤤', ['happy']),
  word('sleepy', 'ねむい', '😴', ['sad']),
  word('sad', 'かなしい', '😢', ['sleepy']),
  word('tired', 'つかれた', '😩'),
]

export const BODY_PARTS: readonly Word[] = [
  word('head', '頭'),
  word('eyes', '目', undefined, ['ears']),
  word('ears', '耳', undefined, ['eyes']),
  word('nose', '鼻', undefined, ['toes']),
  word('mouth', '口'),
  word('shoulders', 'かた'),
  word('knees', 'ひざ', undefined, ['nose']),
  word('toes', 'つま先', undefined, ['nose', 'knees']),
]

const shape = (english: ShapeName, japanese: string, near: readonly string[]): Word => ({
  english,
  japanese,
  memo: [{ type: 'shape', shape: english }, japanese],
  near,
})

export const SHAPES: readonly Word[] = [
  shape('stars', '星', ['squares']),
  shape('squares', '正方形', ['stars', 'circles']),
  shape('circles', '丸', ['squares']),
  shape('triangles', '三角', ['rectangles']),
  shape('rectangles', '長方形', ['triangles']),
  shape('hearts', 'ハート', ['stars']),
]

// 名前の音がにている組。A は「ア」と読む声があるので使わない
export const LETTERS: readonly Word[] = ['BDPVTGECZ', 'MN', 'FSX', 'JKH', 'IY', 'QU', 'LORW'].flatMap((group) =>
  [...group].map((letter): Word => ({
    english: letter,
    japanese: `‹${letter}›`,
    memo: [{ type: 'letter', char: letter }],
    near: [...group].filter((other) => other !== letter),
  })),
)

const NUMBER_WORDS = [
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
]

/** 2 から 20 と、その数と音がにている数 */
const NEAR_NUMBERS: readonly (readonly [number, readonly number[]])[] = [
  [2, [3, 10]],
  [3, [13, 2]],
  [4, [14, 5]],
  [5, [9, 15]],
  [6, [16, 7]],
  [7, [11, 6]],
  [8, [18, 3]],
  [9, [5, 19]],
  [10, [2, 12]],
  [11, [7, 12]],
  [12, [20, 11]],
  [13, [3, 14]],
  [14, [4, 13]],
  [15, [5, 16]],
  [16, [6, 15]],
  [17, [7, 18]],
  [18, [8, 17]],
  [19, [9, 18]],
  [20, [12, 2]],
]

const numberWord = (value: number) => NUMBER_WORDS[value - 1] ?? ''

export const COUNTS: readonly Word[] = NEAR_NUMBERS.map(([value, near]) => ({
  english: numberWord(value),
  japanese: `${value}こ`,
  memo: [`${value}こ`],
  near: near.map(numberWord),
}))

/** 2こから10こ。シールの数に使う */
export const FEW_COUNTS = COUNTS.slice(0, 9)
