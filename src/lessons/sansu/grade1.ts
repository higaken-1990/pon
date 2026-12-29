// 1年生
import { int } from '../random'
import { line, thinkingQuestion } from './thinking'

export const tasu = (thing: string) =>
  thinkingQuestion(() => {
    const first = int(6, 9)
    const second = int(3, first)
    const toTen = 10 - first
    const over = second - toTen
    if (over < 1) return null
    return {
      figure: { type: 'dots', groups: [first, second], compare: false },
      story: `${thing}が ${first}こ。${second}こ もらったよ。ぜんぶで なんこ？`,
      wrongAt: 2,
      good: [
        line(`${second}を {a:${toTen}}と {c:${over}}に わける`),
        line(`${first}に {>a:${toTen}}を たして {b:10}`),
        line(`{>b:10}と {>c:${over}}で ${first + second}`),
      ],
      slips: [null, null, line(`{>b:10}と ${second}で ${10 + second}`)],
      decoys: [`10と ${toTen}で ${10 + toTen}`, `${first}と ${over}で ${first + over}`],
      hint: `${second}を ${toTen}と ${over}に わけたよ。${toTen}は もう つかったから、のこりは…？`,
      oops: `${10 + second}こも つくったら、${toTen}こ あまっちゃった！`,
    }
  })

export const hiku = (thing: string) =>
  thinkingQuestion(() => {
    const eaten = int(6, 9)
    const loose = int(1, eaten - 1)
    const total = 10 + loose
    const fromTen = 10 - eaten
    return {
      figure: { type: 'dots', groups: [10, loose], compare: false },
      story: `${thing}が ${total}こ。${eaten}こ たべたよ。のこりは なんこ？`,
      wrongAt: 2,
      good: [
        line(`${total}は {a:10}と {c:${loose}}`),
        line(`{>a:10}から ${eaten}を とって {b:${fromTen}}`),
        line(`{>b:${fromTen}}と {>c:${loose}}で ${fromTen + loose}`),
      ],
      slips: [null, null, line(`だから {>b:${fromTen}}`)],
      decoys: [`${fromTen}と 10で ${fromTen + 10}`, `${fromTen}と ${eaten}で 10`],
      hint: `10の ほうは ${fromTen}こ のこったよ。${loose}こは どこへ いった？`,
      oops: `${fromTen}こしか ないと おもって、${loose}こ すてちゃった！`,
    }
  })

export const mittsu = (thing: string) =>
  thinkingQuestion(() => {
    const start = int(7, 10)
    const eaten = int(1, 4)
    const given = int(1, 4)
    const left = start - eaten
    if (left <= given || eaten === given) return null
    return {
      story: `${thing}が ${start}こ。${eaten}こ たべて、${given}こ もらったよ。いまは なんこ？`,
      wrongAt: 1,
      good: [line(`${start}－${eaten}＝{a:${left}}`), line(`{>a:${left}}＋${given}＝${left + given}`)],
      slips: [null, line(`{>a:${left}}－${given}＝${left - given}`)],
      decoys: [`${left}＋${eaten}＝${start}`, `${start}＋${given}＝${start + given}`],
      hint: 'もらったら ふえる？ へる？',
      oops: `もらったのに へってる！ ${given * 2}こ たりない！`,
    }
  })

export const keta = (thing: string) =>
  thinkingQuestion(() => {
    const tens = int(2, 6)
    const ones = int(1, 6)
    const added = int(2, 8)
    // くり上がりは出さない。まちがえて十の位に足しても2けたで、十の位と一の位は違う数にする
    if (ones + added > 9 || tens + added > 9 || tens === ones) return null
    const total = tens * 10 + ones
    const wrongTotal = (tens + added) * 10 + ones
    return {
      figure: { type: 'tens', tens, ones, added },
      story: `${thing}が ${total}こ。${added}こ つくったよ。ぜんぶで なんこ？`,
      wrongAt: 1,
      good: [
        line(`${total}は {c:${tens * 10}}と {a:${ones}}`),
        line(`{>a:${ones}}に ${added}を たして {b:${ones + added}}`),
        line(`{>c:${tens * 10}}と {>b:${ones + added}}で ${total + added}`),
      ],
      slips: [null, line(`${tens}に ${added}を たして {b:${tens + added}}`), line(`だから {>b:${wrongTotal}}`)],
      decoys: [`${ones}に ${tens}を たして ${tens + ones}`, `${ones}に ${added}を たして ${ones + added + 1}`],
      hint: `ふえた ${added}こは、10の はこ？ それとも ばら？`,
      oops: `${wrongTotal}こ！？ おみせに はいりきらない！`,
    }
  })

export const juu = (thing: string) =>
  thinkingQuestion(() => {
    const tens = int(2, 9)
    const ones = int(1, 9)
    if (tens === ones) return null
    const total = tens * 10 + ones
    // 「にじゅう」「ご」を読んだとおりに 205 と書く
    const asRead = tens * 100 + ones
    return {
      figure: { type: 'tens', tens, ones, added: 0 },
      story: `${thing}が 10こ はいった はこが ${tens}つと、ばらが ${ones}こ。ぜんぶで なんこ？`,
      wrongAt: 1,
      good: [line(`10が ${tens}つで {a:${tens * 10}}`), line(`{>a:${tens * 10}}と ${ones}で ${total}`)],
      slips: [null, line(`{>a:${tens * 10}}と ${ones}で ${asRead}`)],
      decoys: [`${tens * 10}と ${ones}で ${tens + ones}`, `${tens * 10}と ${ones}で ${ones * 10 + tens}`],
      hint: `${tens * 10}の つぎは ${tens * 10 + 1}だよ。それじゃあ…？`,
      oops: `${asRead}こ！？ はこが 山に なっちゃった！`,
    }
  })

const minuteReading = (minute: number) => `${minute}${[2, 5, 7, 9].includes(minute % 10) ? 'ふん' : 'ぷん'}`

export const tokei = (thing: string) =>
  thinkingQuestion(() => {
    const hour = int(1, 12)
    const number = int(1, 11)
    const minute = number * 5
    // 針が重なると読めないので出さない
    if (number === hour || number === hour + 1) return null
    const minuteLine = (value: number) => `ながい はりが ${number}で ${minuteReading(value)}`
    const minuteStep = (value: number) => line(`ながい はりが ${number}で {b:${minuteReading(value)}}`)
    const now = (value: number) => line(`いまは {>a:${hour}じ}{>b:${minuteReading(value)}}`)
    return {
      figure: { type: 'clock', hour, minute },
      story: `${thing}が やけたよ！ とけいを 見て。いま なんじ なんぷん？`,
      wrongAt: 1,
      arrange: [[0, 1], [2]],
      good: [line(`みじかい はりは ${hour}を すぎたから {a:${hour}じ}`), minuteStep(minute), now(minute)],
      slips: [null, minuteStep(number), now(number)],
      decoys: [minuteLine(minute === 55 ? 50 : minute + 5), minuteLine(number + 10)],
      hint: 'ながい はりは、12から 1まで すすむと 5ふんだよ。',
      oops: `まだ ${hour}じ${minuteReading(number)}だと おもって、おくれちゃった！`,
    }
  })

export const narabi = (thing: string) =>
  thinkingQuestion(() => {
    const people = int(7, 10)
    const position = int(3, people - 3)
    const upTo = (count: number) => `まえから ポンまでは ${count}人`
    const steps = (count: number) => [
      line(`まえから ポンまでは {a:${count}人}`),
      line(`${people}－{>a:${count}}＝${people - count}人`),
    ]
    return {
      figure: { type: 'queue', people },
      story: `${thing}を かう ひとが ${people}人 ならんだよ。ポンは まえから ${position}ばんめ。ポンの うしろは なん人？`,
      wrongAt: 0,
      good: steps(position),
      slips: steps(position + 1),
      decoys: [upTo(position - 1), upTo(people)],
      hint: `まえから 1、2… と、${position}まで かぞえてみて。`,
      oops: `うしろの 1人が、${thing}を もらえなくて ないてる！`,
    }
  })

export const chigai = (thing: string) =>
  thinkingQuestion(() => {
    const pon = int(6, 14)
    const duck = int(3, pon - 2)
    return {
      figure: { type: 'dots', groups: [pon, duck], compare: true },
      story: `ポンの ${thing}は ${pon}こ、アヒルの ${thing}は ${duck}こ。ポンの ほうが なんこ おおい？`,
      wrongAt: 1,
      good: [
        line('おおいのは {a:ポン}'),
        line(`{>a:ポン}から おなじ かずの {b:${duck}こを とる}`),
        line(`${pon}{>b:－${duck}}＝${pon - duck}`),
      ],
      slips: [null, line('{>a:ポン}と アヒルを {b:あわせる}'), line(`${pon}{>b:＋${duck}}＝${pon + duck}`)],
      decoys: ['ポンから 1こ とる', `アヒルに ${duck}こ あげる`],
      hint: '2つを ならべて くらべてみて。はみだした ぶんは？',
      oops: `${pon + duck}こも おおいの！？ ポン、${pon}こしか もってない！`,
    }
  })

export const nagasa = (thing: string) =>
  thinkingQuestion(() => {
    const start = int(2, 4)
    const end = int(start + 3, 10)
    const cells = (count: number) => `ますを かぞえて ${count}こぶん`
    return {
      figure: { type: 'ruler', start, end },
      story: `${thing}を のせる ぼうが あるよ。ながさは、ます なんこぶん？`,
      wrongAt: 2,
      arrange: [[0, 1], [2]],
      good: [
        line(`はじまりは {a:${start}の せん}`),
        line(`おわりは {b:${end}の せん}`),
        line(`{>a:ますを} {>b:かぞえて} ${end - start}こぶん`),
      ],
      slips: [null, null, line(`おわりが {>b:${end}}だから ${end}こぶん`)],
      decoys: [cells(end - start + 1), cells(end - start - 1)],
      hint: 'ぼうの 下に、ますは いくつ ある？',
      oops: `${end}こぶんの はこを かったら、ぶかぶか だった！`,
    }
  })
