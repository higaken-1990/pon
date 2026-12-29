// 3年生の、時こく・ぼうグラフ・長さ・重さ・円・三角形
import { int, pick } from '../random'
import { line, thinkingQuestion } from './thinking'

const hourMinute = (hour: number, minute: number) => `${hour}時${minute}分`

export const clock = (thing: string) =>
  thinkingQuestion(() => {
    const hour = int(1, 11)
    const minute = int(5, 11) * 5
    const travel = int(3, 10) * 5
    // 「時」をまたぐ問題だけにする
    if (minute + travel < 65) return null
    const after = minute + travel - 60
    const untilNext = 60 - minute
    const wrongHour = ((hour + 1) % 12) + 1
    return {
      figure: { type: 'clock', hour, minute },
      story: `${hourMinute(hour, minute)}に しゅっぱつ。${thing}を とどけるのに ${travel}分 かかるよ。つくのは なん時 なん分？`,
      wrongAt: 2,
      good: [
        line(`${hour + 1}時まで あと {a:${untilNext}分}`),
        line(`${travel}分を {>a:${untilNext}分}と {b:${after}分}に わける`),
        line(`${hour + 1}時から {>b:${after}分}で ${hourMinute(hour + 1, after)}`),
      ],
      slips: [null, null, line(`${hour}時から {>b:${after}分}で ${hourMinute(hour, after)}`)],
      decoys: [
        `${hour + 1}時から ${travel}分で ${hourMinute(hour + 1, travel)}`,
        `${wrongHour}時から ${after}分で ${hourMinute(wrongHour, after)}`,
      ],
      hint: '長い はりが 12を とおったよ。「時」は どう なる？',
      oops: `${hourMinute(hour, after)}って… しゅっぱつより まえに ついちゃった！？`,
    }
  })

export const graph = (thing: string) =>
  thinkingQuestion(() => {
    const unit = pick([2, 5, 10])
    const left = int(3, 9)
    const middle = int(3, 9)
    const right = int(3, 9)
    if (left === middle || middle === right || left === right) return null
    return {
      figure: { type: 'graph', unit, values: [left, middle, right] },
      story: `きのう うれた 数の ぼうグラフ。いちばん 左の ${thing}は、なんこ うれた？`,
      wrongAt: 1,
      good: [
        line(`0から {a:${unit * 5}}までに 5めもり`),
        line(`1めもりは {>ab:${unit}こ}`),
        line(`ぼうは ${left}めもりで {>b:${left * unit}こ}`),
      ],
      slips: [null, line('1めもりは {>ab:1こ}'), line(`ぼうは ${left}めもりで {>b:${left}こ}`)],
      decoys: [2, 5, 10, 3]
        .filter((other) => other !== unit)
        .slice(0, 2)
        .map((other) => `1めもりは ${other}こ`),
      hint: `5めもりで ${unit * 5}こ。1めもりだと？`,
      oops: `${left}こしか つくらなかったら、${left * (unit - 1)}こ たりない！`,
    }
  })

export const length = (thing: string) =>
  thinkingQuestion(() => {
    const kilometers = int(2, 8)
    const meters = int(1, 9) * 10
    const converted = kilometers * 1000
    return {
      story: `${thing}の おとどけ先まで ${kilometers}km${meters}m。mだけで いうと なんm？`,
      wrongAt: 2,
      good: [
        line('1km＝{a:1000m}', '1キロは 1000メートル！'),
        line(`${kilometers}km＝{>ab:${converted}m}`, `${kilometers}キロは ${converted}メートル！`),
        line(`{>b:${converted}}＋${meters}＝${converted + meters}m`),
      ],
      slips: [null, null, line(`{>b:${converted}}＋${meters}＝${converted + meters * 10}m`)],
      decoys: [
        `${converted}＋${meters}＝${kilometers * 10000 + meters}m`,
        `${converted}＋${meters}＝${kilometers * 100 + meters}m`,
      ],
      hint: `${converted}に ${meters}を たすよ。${meters / 10}は どの くらいに かく？`,
      oops: `${converted + meters * 10}m あるいたら、とおりすぎちゃった！`,
    }
  })

export const weight = (thing: string) =>
  thinkingQuestion(() => {
    const kilograms = int(2, 8)
    const grams = int(11, 95) * 10
    const steps = (perKilogram: number) => {
      const converted = kilograms * perKilogram
      return [
        line(`1kg＝{a:${perKilogram}g}`, `1キロは ${perKilogram}グラム！`),
        line(`${kilograms}kg＝{>ab:${converted}g}`, `だから ${kilograms}キロは ${converted}グラム！`),
        line(`{>b:${converted}}＋${grams}＝${converted + grams}g`),
      ]
    }
    return {
      story: `${thing}の はこの おもさは ${kilograms}kg${grams}g。gだけで いうと なんg？`,
      wrongAt: 0,
      good: steps(1000),
      slips: steps(100),
      decoys: ['1kg＝10g', '1kg＝10000g'],
      hint: '「キロ」が つくと、1000ばいに なるよ。',
      oops: `${kilograms * 100 + grams}gって きいたのに、おもすぎて もちあがらない！`,
    }
  })

export const circle = (thing: string) =>
  thinkingQuestion(() => {
    const radius = int(2, 9)
    const count = int(2, 5)
    return {
      figure: { type: 'balls', radius, count },
      story: `半径 ${radius}cmの まるい ${thing}が ${count}こ、はこに ぴったり 1れつ。はこの よこは なんcm？`,
      wrongAt: 0,
      good: [
        line('直径は 半径の {a:2つ分}'),
        line(`だから 直径は {>ab:${radius * 2}cm}`),
        line(`{>b:${radius * 2}}×${count}＝${radius * 2 * count}cm`),
      ],
      slips: [
        line('直径は 半径と {a:おなじ}'),
        line(`だから 直径は {>ab:${radius}cm}`),
        line(`{>b:${radius}}×${count}＝${radius * count}cm`),
      ],
      decoys: ['直径は 半径の 3つ分', '直径は 半径の はんぶん'],
      hint: '半径は まんなかから まわりまで。はしから はしまでは？',
      oops: `${radius * count}cmの はこだと、はんぶんしか はいらない！`,
    }
  })

export const sankaku = (thing: string) =>
  thinkingQuestion(() => {
    const side = int(5, 9)
    const base = int(3, 9)
    if (side === base) return null
    return {
      figure: { type: 'triangle', side, base },
      story: `${thing}の かんばんは 二等辺三角形。おなじ 長さの へんは ${side}cm、のこりの へんは ${base}cm。まわりは なんcm？`,
      wrongAt: 0,
      good: [
        line('長さの おなじ へんは {a:2つ}'),
        line(`へんは {>ab:${side}cmと ${side}cm}と ${base}cm`),
        line(`{>b:${side}＋${side}}＋${base}＝${side * 2 + base}cm`),
      ],
      slips: [
        line('長さの おなじ へんは {a:1つ}'),
        line(`へんは {>ab:${side}cm}と ${base}cm`),
        line(`{>b:${side}}＋${base}＝${side + base}cm`),
      ],
      decoys: ['長さの おなじ へんは 3つ', '長さの おなじ へんは ない'],
      hint: 'えの 赤い しるしは、いくつ ついてる？',
      oops: `${side + base}cmの リボンを まいたら、${side}cm たりない！`,
    }
  })
