// 3年生の、わり算と □ を使った式
import { int } from '../random'
import { line, thinkingQuestion } from './thinking'

export const boxes = (thing: string) =>
  thinkingQuestion(() => {
    const perBox = int(3, 9)
    const fullBoxes = int(3, 7)
    const rest = int(1, perBox - 1)
    const total = perBox * fullBoxes + rest
    return {
      story: `${thing}が ${total}こ。1はこに ${perBox}こまで はいるよ。ぜんぶ いれるには、はこは いくつ いる？`,
      wrongAt: 1,
      good: [
        line(
          `${total}÷${perBox}＝${fullBoxes} あまり ${rest}`,
          `${total}わる${perBox}は ${fullBoxes} あまり ${rest}！`,
        ),
        line(`あまりの ${rest}こにも はこが いる`),
        line(`${fullBoxes}＋1で はこは ${fullBoxes + 1}つ`),
      ],
      slips: [null, line(`あまりの ${rest}こは いれなくて いい`), line(`だから はこは ${fullBoxes}つ`)],
      decoys: [`あまりの ${rest}こは ぜんぶ べつの はこ`, `あまりの ${rest}こを ${perBox}こに ふやす`],
      hint: `もんだいは「ぜんぶ いれる」だよ。${rest}こは どこに いれる？`,
      oops: `${thing}が ${rest}こ、はこに はいれなくて ないてる！`,
    }
  })

export const rest = (thing: string) =>
  thinkingQuestion(() => {
    const perBox = int(3, 8)
    const filled = int(3, 8)
    const remainder = int(1, perBox - 1)
    const total = perBox * filled + remainder
    const tooMany = remainder + perBox
    const largest = (times: number) =>
      `${total}までで いちばん 大きい ${perBox}のだんは ${perBox}×${times}＝${perBox * times}`
    const steps = (times: number, left: number) => [
      line(largest(times)),
      line(`${total}－${perBox * times}＝${left}`),
      line(`${times}はこ できて ${left}こ あまる`),
    ]
    return {
      story: `${thing}が ${total}こ。1はこに ${perBox}こずつ いれるよ。なんはこ できて、なんこ あまる？`,
      wrongAt: 0,
      good: steps(filled, remainder),
      slips: steps(filled - 1, tooMany),
      decoys: [largest(filled + 1), largest(filled - 2)],
      hint: `あまりが ${tooMany}こ。もう 1はこ できないかな？`,
      oops: `${tooMany}こも あまった！ もう 1はこ できたのに！`,
    }
  })

export const bai = (thing: string) =>
  thinkingQuestion(() => {
    const small = int(3, 9)
    const times = int(2, 6)
    const large = small * times
    const difference = large - small
    return {
      story: `大きい はこには ${thing}が ${large}こ、小さい はこには ${small}こ。大きい はこは、小さい はこの なんばい？`,
      wrongAt: 0,
      good: [
        line(`${large}こは ${small}この いくつ分か 見る`),
        line(`${large}÷${small}＝${times}`),
        line(`だから ${times}ばい`),
      ],
      slips: [
        line(`${large}こは ${small}こより いくつ 多いか 見る`),
        line(`${large}－${small}＝${difference}`),
        line(`だから ${difference}ばい`),
      ],
      decoys: [`${large}こと ${small}こで あわせて いくつか 見る`, `${small}こは ${large}この いくつ分か 見る`],
      hint: `${small}この まとまりが いくつ あれば、${large}こに なる？`,
      oops: `${difference}ばいの はこを たのんだら、大きすぎて トラックに のらない！`,
    }
  })

export const shikaku = (thing: string) =>
  thinkingQuestion(() => {
    const first = int(12, 48)
    const added = int(11, 39)
    const total = first + added
    return {
      story: `${thing}が なんこか あるよ。${added}こ もらったら、${total}こに なった。はじめは なんこ？`,
      wrongAt: 1,
      good: [line(`はじめを □に すると □＋${added}＝${total}`), line(`□＝${total}－${added}`), line(`□＝${first}`)],
      slips: [null, line(`□＝${total}＋${added}`), line(`□＝${total + added}`)],
      decoys: [`□＝${total}×${added}`, `□＝${total}＋${total}`],
      hint: `もらう まえは、${total}こより おおい？ すくない？`,
      oops: `はじめから ${total + added}こ！？ ふえすぎて おみせが うまった！`,
    }
  })
