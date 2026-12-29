// 3年生の、分数・小数・大きい数・2けたのかけ算
import { int } from '../random'
import type { Anchor, Line, RichPart } from '../types'
import { line, thinkingQuestion } from './thinking'

const fractionPart = (top: number, bottom: number): RichPart => ({ type: 'fraction', top, bottom })

const anchor = (parts: readonly RichPart[], to?: string, from?: string): Anchor => ({
  type: 'anchor',
  ...(to && { to }),
  ...(from && { from }),
  parts,
})

export const fraction = () =>
  thinkingQuestion(() => {
    const parts = int(4, 9)
    const pon = int(1, parts - 2)
    const duck = int(1, parts - 1 - pon)
    const sum = pon + duck
    const unitsText = (count: number, bottom: number): RichPart[] => [
      'あわせて ',
      fractionPart(1, bottom),
      `が ${count}つ分`,
    ]
    const units = (count: number, bottom: number): Line => ({
      text: unitsText(count, bottom),
      marked: ['あわせて ', anchor([fractionPart(1, bottom), `が ${count}つ分`], 'a', 'b')],
      voice: `あわせて、${bottom}ぶんの1が ${count}つぶん！`,
    })
    const result = (bottom: number): Line => ({
      text: ['こたえは ', fractionPart(sum, bottom)],
      marked: ['こたえは ', anchor([fractionPart(sum, bottom)], 'b')],
      voice: `こたえは ${bottom}ぶんの ${sum}！`,
    })
    return {
      figure: { type: 'cake', first: pon, second: duck, pieces: parts },
      story: [
        `1本の カステラを ${parts}つに わけて、ポンが `,
        fractionPart(pon, parts),
        '、アヒルが ',
        fractionPart(duck, parts),
        ' たべた。あわせて どれだけ？',
      ],
      wrongAt: 1,
      good: [
        {
          text: [fractionPart(1, parts), `が ${pon}つ分と ${duck}つ分`],
          marked: [fractionPart(1, parts), 'が ', anchor([`${pon}つ分と ${duck}つ分`], undefined, 'a')],
          voice: `${parts}ぶんの1が、${pon}つぶんと ${duck}つぶん！`,
        },
        units(sum, parts),
        result(parts),
      ],
      slips: [null, units(sum, parts * 2), result(parts * 2)],
      decoys: [unitsText(sum + 1, parts), unitsText(sum, parts + 1)],
      hint: 'カステラの 1つ分の 大きさは、あわせたら かわるかな？ えを 見てみて。',
      oops: `${parts * 2}こに きったら、ちいさく なりすぎた！`,
    }
  })

export const big = (thing: string) =>
  thinkingQuestion(() => {
    const tens = int(2, 8)
    const ones = int(2, 9)
    return {
      story: `${thing}が 1000こ はいった コンテナが ${tens * 10 + ones}こ。ぜんぶで なんこ？`,
      wrongAt: 1,
      arrange: [[0], [1, 2], [3]],
      good: [
        line('1000が 10こで {a:10000}'),
        line(`1000が ${tens}0こで {>ab:${tens}0000}`),
        line(`1000が ${ones}こで {c:${ones}000}`),
        line(`{>b:あわせ}{>c:て} ${tens}${ones}000`),
      ],
      slips: [null, line(`1000が ${tens}0こで {>ab:${tens}000}`), null, line(`{>b:あわせ}{>c:て} ${tens + ones}000`)],
      decoys: [`1000が ${tens}0こで ${tens}00`, `1000が ${tens}0こで ${tens}00000`],
      hint: `10こで 10000。それが ${tens}つ ぶん だよ。`,
      oops: `${tens + ones}000こしか たのんでない！ ぜんぜん たりない！`,
    }
  })

export const shosu = (thing: string) =>
  thinkingQuestion(() => {
    const first = int(2, 9)
    const second = int(2, 9)
    const tenths = first + second
    // 0.1 が 10こを こえて、1 にくり上がる問題だけにする
    if (tenths < 11) return null
    return {
      story: `${thing}を つくるよ。ぎゅうにゅうを 0.${first}Lと 0.${second}L つかうと、あわせて なんL？`,
      wrongAt: 2,
      good: [
        line(`0.${first}は 0.1が {a:${first}こ}、0.${second}は {c:${second}こ}`),
        line(`{>a:あわせ}{>c:て} 0.1が {b:${tenths}こ}`),
        line(`0.1が {>b:${tenths}こ}で ${tenths / 10}L`),
      ],
      slips: [null, null, line(`0.1が {>b:${tenths}こ}で 0.${tenths}L`)],
      decoys: [`0.1が ${tenths}こで ${tenths}L`, `0.1が ${tenths}こで 10.${tenths - 10}L`],
      hint: '0.1が 10こで、いくつに なる？',
      oops: `0.${tenths}Lしか いれなかったら、カチカチの ${thing}に なった！`,
    }
  })

export const mul2 = (thing: string) =>
  thinkingQuestion(() => {
    const perBox = int(12, 39)
    const tens = int(2, 3)
    const ones = int(2, 9)
    const boxCount = tens * 10 + ones
    const answer = perBox * boxCount
    // 十の位を、10のまとまりと考えずにかけた答え
    const wrongAnswer = perBox * ones + perBox * tens
    return {
      story: `1はこに ${thing}が ${perBox}こ。${boxCount}はこ とどけるよ。ぜんぶで なんこ？`,
      wrongAt: 2,
      arrange: [[0], [2, 1], [3]],
      good: [
        line(`${boxCount}を {a:${tens}0}と {c:${ones}}に わける`),
        line(`${perBox}{>c:×${ones}}＝{d:${perBox * ones}}`),
        line(`${perBox}{>a:×${tens}0}＝{b:${perBox * tens * 10}}`),
        line(`{>d:${perBox * ones}}＋{>b:${perBox * tens * 10}}＝${answer}`),
      ],
      slips: [
        null,
        null,
        line(`${perBox}{>a:×${tens}}＝{b:${perBox * tens}}`),
        line(`{>d:${perBox * ones}}＋{>b:${perBox * tens}}＝${wrongAnswer}`),
      ],
      decoys: [`${perBox}×${tens}0＝${perBox * tens * 100}`, `${perBox}×${tens}00＝${perBox * tens * 10}`],
      hint: `${boxCount}はこは、${ones}はこと、あと なんはこ？`,
      oops: `${wrongAnswer}こしか とどかない！ ${answer - wrongAnswer}こも たりない！`,
    }
  })
