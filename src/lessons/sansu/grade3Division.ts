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
          `${total}÷${perBox}＝{c:${fullBoxes}} {a:あまり ${rest}}`,
          `${total}わる${perBox}は ${fullBoxes} あまり ${rest}！`,
        ),
        line(`{>a:あまりの ${rest}こ}にも {b:はこが いる}`),
        line(`${fullBoxes}{>b:＋1}で はこは ${fullBoxes + 1}つ`),
      ],
      slips: [null, line(`{>a:あまりの ${rest}こ}は {b:いれなくて いい}`), line(`だから はこは {>b:${fullBoxes}つ}`)],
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
      line(`${total}までで いちばん 大きい ${perBox}のだんは ${perBox}×${times}＝{a:${perBox * times}}`),
      line(`${total}－{>a:${perBox * times}}＝{b:${left}}`),
      line(`${times}はこ できて {>b:${left}こ} あまる`),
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
        line(`${large}こは ${small}この {a:いくつ分}か 見る`),
        line(`${large}{>a:÷${small}}＝{b:${times}}`),
        line(`だから {>b:${times}ばい}`),
      ],
      slips: [
        line(`${large}こは ${small}こより {a:いくつ 多い}か 見る`),
        line(`${large}{>a:－${small}}＝{b:${difference}}`),
        line(`だから {>b:${difference}ばい}`),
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
      good: [
        line(`はじめを □に すると □{a:＋${added}＝${total}}`),
        line(`□＝{>ab:${total}－${added}}`),
        line(`□＝{>b:${first}}`),
      ],
      slips: [null, line(`□＝{>ab:${total}＋${added}}`), line(`□＝{>b:${total + added}}`)],
      decoys: [`□＝${total}×${added}`, `□＝${total}＋${total}`],
      hint: `もらう まえは、${total}こより おおい？ すくない？`,
      oops: `はじめから ${total + added}こ！？ ふえすぎて おみせが うまった！`,
    }
  })
