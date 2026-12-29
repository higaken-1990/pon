// 答えの正しさは、作る側の計算を使わず、問題に出ている数から別の解き方で確かめる
import assert from 'node:assert/strict'
import { describe, expect, test } from 'vitest'
import { seeded } from '../../../test/seeded'
import { plain } from '../rich'
import type { ColumnQuestion, Digit, Figure, Line, Operator, Rich, ThinkingQuestion } from '../types'
import { digitsToNumber, makeColumnQuestion, solveColumn, type Mistake } from './column'
import { sansu1, sansu3 } from '.'

const SEEDS = 20000

/** 分数は、上・下の順に数える */
const numbersIn = (rich: Rich): number[] => {
  const parts = typeof rich === 'string' ? [rich] : rich
  return parts.flatMap((part) => {
    if (typeof part !== 'string') return part.type === 'fraction' ? [part.top, part.bottom] : []
    return (part.match(/\d+(?:\.\d+)?/g) ?? []).map(Number)
  })
}

const OPERATIONS: Record<string, (x: number, y: number) => number> = {
  '＋': (x, y) => x + y,
  '－': (x, y) => x - y,
  '×': (x, y) => x * y,
  '÷': (x, y) => Math.floor(x / y),
  たす: (x, y) => x + y,
  ひく: (x, y) => x - y,
  かける: (x, y) => x * y,
}

function calculate(sign: string, x: number, y: number) {
  const operation = OPERATIONS[sign]
  assert(operation, `知らない記号: ${sign}`)
  return operation(x, y)
}

/** 1行ずつ: 式は全部正しいか、負の数が出ないか、分けた数を合わせると元に戻るか */
function assertSound(text: string, voice: string, where: string) {
  const equations = text.matchAll(/(\d+)([＋－×÷])(\d+)(?:＋(\d+))?＝(\d+)(?: あまり (\d+))?/g)
  for (const [, x, sign = '', y, more, result, remainder] of equations) {
    assert.equal(calculate(sign, Number(x), Number(y)) + Number(more ?? 0), Number(result), where)
    if (remainder) assert.equal(Number(x) % Number(y), Number(remainder), where)
  }
  for (const [, x, sign = '', y, result] of voice.matchAll(/(\d+)(ひく|たす|かける)(\d+)は (\d+)/g)) {
    assert.equal(calculate(sign, Number(x), Number(y)), Number(result), where)
  }
  const split = text.match(/^(\d+)(?:分)?を (\d+)(?:分)?と (\d+)(?:分)?に わける$/)
  if (split) assert.equal(Number(split[2]) + Number(split[3]), Number(split[1]), where)
  assert.doesNotMatch(voice, /-\d|ひけない(?!。左から 1 くりさげて| じゃあ|！)/, where)
}

type Solver = (numbers: number[], figure: Figure | undefined) => number[]

function figureAs<T extends Figure['type']>(figure: Figure | undefined, type: T) {
  const isType = (value: Figure): value is Extract<Figure, { type: T }> => value.type === type
  assert(figure && isType(figure), `図が ${type} でない`)
  return figure
}

/** 1つずつ数える */
const count = (from: number, to: number, step = 1) => {
  let total = 0
  for (let at = from; at < to; at += step) total++
  return total
}

const SOLVERS: Record<string, Solver> = {
  clock: ([hour = 0, minute = 0, travel = 0]) => {
    let total = hour * 60 + minute
    for (let passed = 0; passed < travel; passed++) total++
    return [Math.floor(total / 60), total % 60]
  },
  graph: (_, figure) => {
    const { unit, values } = figureAs(figure, 'graph')
    let total = 0
    for (let mark = 0; mark < (values[0] ?? 0); mark++) total += unit
    return [total]
  },
  boxes: ([total = 0, , perBox = 0]) => [count(0, total, perBox)],
  rest: ([total = 0, , perBox = 0]) => {
    let left = total
    let filled = 0
    for (; left >= perBox; filled++) left -= perBox
    return [filled, left]
  },
  length: ([kilometers = 0, meters = 0]) => [kilometers * 1000 + meters],
  weight: ([kilograms = 0, grams = 0]) => [kilograms * 1000 + grams],
  fraction: ([, parts = 0, pon = 0, ponParts, duck = 0, duckParts]) => {
    assert(parts === ponParts && parts === duckParts && pon + duck < parts)
    return [pon + duck, parts]
  },
  circle: ([radius = 0, amount = 0]) => [radius * 2 * amount],
  big: ([, containers = 0]) => [containers * 1000],
  bai: ([large = 0, small = 1]) => {
    assert.equal(large % small, 0)
    return [count(0, large, small)]
  },
  sankaku: ([side = 0, base = 0]) => [[side, base, side].reduce((sum, edge) => sum + edge)],
  shosu: ([first = 0, second = 0]) => [(Math.round(first * 10) + Math.round(second * 10)) / 10],
  mul2: ([, perBox = 0, boxCount = 0]) => {
    let total = 0
    for (let box = 0; box < boxCount; box++) total += perBox
    return [total]
  },
  shikaku: ([added = 0, total = 0]) => {
    let first = 0
    while (first + added < total) first++
    return [first]
  },
  tasu: ([first = 0, second = 0]) => [first + second],
  hiku: ([total = 0, eaten = 0]) => [total - eaten],
  mittsu: ([start = 0, eaten = 0, given = 0]) => [start - eaten + given],
  keta: ([total = 0, added = 0]) => [total + added],
  juu: ([, tens = 0, ones = 0]) => {
    let total = ones
    for (let box = 0; box < tens; box++) total += 10
    return [total]
  },
  tokei: (_, figure) => {
    const { hour, minute } = figureAs(figure, 'clock')
    return [hour, minute]
  },
  narabi: ([people = 0, position = 0]) => [count(position, people)],
  chigai: ([pon = 0, duck = 0]) => [pon - duck],
  nagasa: (_, figure) => {
    const { start, end } = figureAs(figure, 'ruler')
    return [count(start, end)]
  },
}

/** 最後の行のうち、答えにあたる数 */
function answerIn(id: string, lines: readonly Line[]) {
  const numbers = numbersIn(lines.at(-1)?.text ?? '')
  if (['rest', 'fraction', 'tokei'].includes(id)) return numbers
  return numbers.slice(id === 'clock' ? -2 : -1)
}

/** 種類ごとの、途中の行の確かめ */
const EXTRA: Record<string, (question: ThinkingQuestion, story: number[], where: string) => void> = {
  // 分数は、下の数が分けた数
  fraction: (question, [, parts], where) => {
    const [unit, bottom] = numbersIn(question.good[0]?.text ?? '')
    assert(unit === 1 && bottom === parts, where)
  },
  // 針が重なると読めないので、長い針の指す数は、短い針の両どなりを避ける
  tokei: (question, _, where) => {
    const { hour, minute } = figureAs(question.figure, 'clock')
    assert(minute / 5 !== hour && minute / 5 !== hour + 1, where)
  },
  graph: (question, _, where) => {
    const { unit } = figureAs(question.figure, 'graph')
    const [scale, perMark] = question.good.map((line) => numbersIn(line.text))
    assert.deepEqual(scale, [0, unit * 5, 5], where)
    assert.equal(perMark?.[1], unit, where)
  },
  boxes: (question, [total = 0, one, perBox = 0], where) => {
    assert.equal(one, 1, where)
    assert.equal(total % perBox, numbersIn(question.good[1]?.text ?? '')[0], where)
  },
  rest: (_, [, one], where) => assert.equal(one, 1, where),
  tasu: (question, [first, second], where) => {
    const [split = [], fill = []] = question.good.map((line) => numbersIn(line.text))
    const [whole, toTen = 0, over = 0] = split
    const [base, filled, ten] = fill
    assert(second === whole && toTen + over === second && base === first && filled === toTen, where)
    assert(Number(base) + Number(filled) === ten && ten === 10, where)
  },
  clock: (question, [hour = 0, minute = 0, travel], where) => {
    const [until = [], split = []] = question.good.map((line) => numbersIn(line.text))
    assert(until[0] === hour + 1 && minute + Number(until[1]) === 60, where)
    assert(split[0] === travel && split[1] === until[1], where)
  },
}

const thinkingSkills = [...sansu1.skills, ...sansu3.skills].filter(
  (skill) => seeded(0, () => skill.make('ドーナツ')).form === 'thinking',
)

test('筆算でない種類は、全部に別の解き方がある', () => {
  expect(Object.keys(SOLVERS).sort()).toEqual(thinkingSkills.map((skill) => skill.id).sort())
})

test.each(thinkingSkills)('$id の答えと手順が正しい', ({ id, make }) => {
  const solve = SOLVERS[id]
  assert(solve)
  for (let seed = 0; seed < SEEDS; seed++) {
    const question = seeded(seed, () => make('ドーナツ'))
    const where = `${id} 種${seed}`
    assert(question.form === 'thinking', where)
    const story = numbersIn(question.story)
    const answer: number[] = solve(story, question.figure)
    assert.deepEqual(answerIn(id, question.good), answer, where)
    assert.notDeepEqual(answerIn(id, question.pon), answer, where)

    const { good, pon, wrongAt, choices } = question
    assert.equal(good.length, pon.length, where)
    assert.equal(
      good.findIndex((line, index) => plain(line.text) !== plain(pon[index]?.text ?? '')),
      wrongAt,
      where,
    )
    const shownChoices = choices.map(plain)
    assert.equal(new Set(shownChoices).size, 4, where)
    assert(shownChoices.includes(plain(good[wrongAt]?.text ?? '')), where)
    assert(shownChoices.includes(plain(pon[wrongAt]?.text ?? '')), where)

    // 文を区切って出すので、区切っても欠けない文にする
    const storyText = plain(question.story)
    assert.equal(storyText.match(/[^。？]+[。？]*/g)?.join(''), storyText, where)

    for (const line of good) assertSound(plain(line.text), line.voice, where)
    EXTRA[id]?.(question, story, where)

    if (id === 'clock' || id === 'tokei') assert(Number(answer[0]) <= 12 && Number(answer[1]) < 60, where)
    assert.doesNotMatch(JSON.stringify(question), /undefined|NaN|null|[<>]|-\d/, where)
  }
})

describe('筆算', () => {
  const digits = (operator: Operator, a: number, b: number, mistake: Mistake) =>
    digitsToNumber(solveColumn(operator, a, b, mistake))

  test('よくあるまちがいの例', () => {
    expect(digits('＋', 358, 267, 'carry')).toBe(515)
    expect(digits('－', 503, 178, 'flip')).toBe(475)
    expect(digits('－', 523, 178, 'borrow')).toBe(455)
    expect(digits('×', 47, 6, 'mul')).toBe(242)
    expect(solveColumn('－', 503, 178)[1]?.voice).toMatch(/^0だから、左の くらいから くりさげて 9。9ひく7は 2/)
  })

  const assertDigits = (digitList: readonly Digit[], where: string) => {
    for (const { digit, voice } of digitList) {
      assert(digit >= 0 && digit <= 9, where)
      assert.doesNotMatch(voice, /-\d/, where)
    }
  }

  const assertColumn = (question: ColumnQuestion, where: string) => {
    const { operator, a, b, answer, good, pon } = question
    assert.equal(answer, calculate(operator, a, b), where)
    assert.equal(digitsToNumber(good), answer, where)
    assert(good.length <= 4, where)
    assertDigits(good, where)
    assertDigits(pon, where)
    for (const { digit, voice } of good) assertSound(String(digit), voice, where)
    // 画面に出すくり上がりの小さい数。右から i 列目までの部分の計算から出す
    good.forEach(({ carry }, place) => {
      const unit = 10 ** (place + 1)
      const last = place === good.length - 1
      const expected =
        operator === '＋'
          ? Math.floor(((a % unit) + (b % unit)) / unit)
          : operator === '×' && !last
            ? Math.floor(((a % unit) * b) / unit)
            : 0
      // かけ算で最後の列からあふれた分は、次の列の数として書くので、印は出さない
      const hidden = operator === '×' && place >= String(a).length - 1
      assert.equal(carry, hidden ? 0 : expected, where)
    })
    // 3けたまで。かけ算は2けた×1けた
    if (operator === '×') assert(a >= 23 && a <= 98 && b >= 3 && b <= 9, where)
    else assert(a >= 301 && a <= 899 && b >= 125 && b <= 589 && answer >= 0 && answer <= 999, where)
  }

  test.each<[Operator, Mistake | undefined]>([
    ['＋', 'carry'],
    ['－', 'flip'],
    ['－', 'borrow'],
    ['×', 'mul'],
    ['＋', undefined],
    ['－', undefined],
    ['×', undefined],
  ])('%s %s', (operator, mistake) => {
    for (let seed = 0; seed < SEEDS; seed++) {
      const question = seeded(seed, () => makeColumnQuestion(operator, mistake))
      const where = `${operator} ${mistake} 種${seed}`
      assertColumn(question, where)
      assert.equal(question.good.length, question.pon.length, where)
      if (mistake) assert.notEqual(digitsToNumber(question.pon), question.answer, where)
      else assert.equal(digitsToNumber(question.pon), question.answer, where)
      // くり上がりを忘れるまちがいでは、ポンの筆算に小さい1を出さない
      if (mistake === 'carry' || mistake === 'mul')
        assert(
          question.pon.every(({ carry }) => carry === 0),
          where,
        )
    }
  })
})
