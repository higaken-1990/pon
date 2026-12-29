// 筆算の問題は数だけを持つので、品物の話・やらかしの結末・ヒントはここで作る
import type { ColumnQuestion, Digit, Operator } from '../lessons/types'

type Story = (a: number, b: number, thing: string) => string

const STORIES: Readonly<Record<Operator, readonly [Story, Story]>> = {
  '＋': [
    (a, b, thing) => `きのう ${thing}が ${a}こ、きょうは ${b}こ うれたよ。あわせて なんこ ちゅうもんする？`,
    (a, b, thing) => `${thing}を 東の まちへ ${a}こ、西の まちへ ${b}こ とどけるよ。あわせて なんこ？`,
  ],
  '－': [
    (a, b, thing) => `${thing}が ${a}こ あったけど、ポンが ${b}こ つまみぐい。のこりは なんこ？`,
    (a, b, thing) => `${thing}を ${a}こ つくるよ。もう ${b}こ できた。あと なんこ？`,
  ],
  '×': [
    (a, b, thing) => `1はこに ${thing}が ${a}こ。${b}はこ とどけるよ。ぜんぶで なんこ？`,
    // かけ算の2つ目は、値段の話
    (a, b, thing) => `${thing}は 1こ ${a}円。${b}こ かうと なん円？`,
  ],
}

export function columnStory({ operator, a, b }: ColumnQuestion, thing: string) {
  const second = Math.random() < 0.5
  return { story: STORIES[operator][second ? 1 : 0](a, b, thing), priceInYen: second && operator === '×' }
}

/** 右の位から並んだ数字を、1つの数にする */
export const columnNumber = (digits: readonly Digit[]) =>
  digits.reduce((sum, { digit }, place) => sum + digit * 10 ** place, 0)

/** まちがえたままだと起きること */
export function columnOops(question: ColumnQuestion, thing: string, priceInYen: boolean) {
  const written = columnNumber(question.pon)
  const over = written - question.answer
  const gap = Math.abs(over)
  return priceInYen
    ? `${written}円 はらったら ${gap}円 ${over > 0 ? 'はらいすぎ' : 'たりない'}！`
    : `${thing}が ${written}こ とどいた！ ${gap}こ ${over > 0 ? 'おおい' : 'たりない'}！`
}

const digitAt = (value: number, place: number) => Math.floor(value / 10 ** place) % 10

/** place は右から何番目の位か（一の位が 0） */
export function columnHint({ operator, a, b }: ColumnQuestion, place: number) {
  if (operator === '×')
    return place < String(a).length
      ? `${digitAt(a, place)}かける${b}に、右から くりあげた数は あるかな？`
      : 'その 右の 計算から、くりあがって くる数だよ'
  const top = digitAt(a, place)
  const bottom = digitAt(b, place)
  return operator === '＋'
    ? `${top}たす${bottom}に、右からの くりあがりは あるかな？`
    : `${top}ひく${bottom}。ひけるかな？ 右の くらいに 1 くりさげて いないかな？`
}
