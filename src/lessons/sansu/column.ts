import { int, redraw } from '../random'
import type { ColumnQuestion, Digit, Operator } from '../types'

/** 小3で起きやすいまちがいの型。教えることの id と同じ名前 */
export type Mistake = 'carry' | 'flip' | 'borrow' | 'mul'

const digitAt = (value: number, place: number) => Math.floor(value / 10 ** place) % 10
const digitCount = (value: number) => String(value).length

function addColumns(a: number, b: number, mistake?: Mistake): Digit[] {
  const forgets = mistake === 'carry'
  let carry = 0
  return Array.from({ length: digitCount(a) }, (_, place) => {
    const top = digitAt(a, place)
    const bottom = digitAt(b, place)
    const carried = forgets ? 0 : carry
    const sum = top + bottom + carried
    carry = sum > 9 ? 1 : 0
    const reading = `${top}たす${bottom}${carried ? 'たす くりあがりの1' : ''}は ${sum}。`
    const next = carry ? `${sum % 10}を かいて…${forgets ? 'つぎ！' : '1 くりあげ！'}` : `${sum}！`
    return { digit: sum % 10, voice: reading + next, carry: forgets ? 0 : carry }
  })
}

/** ひけない時に、下から上を引いてしまう */
function subtractFlipped(a: number, b: number): Digit[] {
  return Array.from({ length: digitCount(a) }, (_, place) => {
    const top = digitAt(a, place)
    const bottom = digitAt(b, place)
    const voice =
      top < bottom
        ? `${top}ひく${bottom}は…ひけない！ じゃあ ${bottom}ひく${top}で ${bottom - top}！`
        : `${top}ひく${bottom}は ${top - bottom}！`
    return { digit: Math.abs(top - bottom), voice, carry: 0 }
  })
}

function subtractColumns(a: number, b: number, mistake?: Mistake): Digit[] {
  const forgets = mistake === 'borrow'
  let borrow = 0
  return Array.from({ length: digitCount(a) }, (_, place) => {
    const top = digitAt(a, place)
    const bottom = digitAt(b, place)
    const lent = forgets ? 0 : borrow
    const rest = top - lent
    const difference = rest - bottom
    borrow = difference < 0 ? 1 : 0
    const reduced = lent ? `1 くりさげたから ${rest}。` : ''
    const subtraction = borrow
      ? `${rest}ひく${bottom}は ひけない。左から 1 くりさげて ${rest + 10}ひく${bottom}は ${difference + 10}！`
      : `${rest}ひく${bottom}は ${difference}！`
    // 0 から 1 くりさげていた時は、さらに左から借りて 9 にする
    const voice =
      rest < 0 ? `0だから、左の くらいから くりさげて 9。9ひく${bottom}は ${difference + 10}！` : reduced + subtraction
    return { digit: (difference + 10) % 10, voice, carry: 0 }
  })
}

/** かける数は1けた */
function multiplyColumns(a: number, b: number, mistake?: Mistake): Digit[] {
  const forgets = mistake === 'mul'
  const digits: Digit[] = []
  let carry = 0
  for (let place = 0; place < digitCount(a); place++) {
    const top = digitAt(a, place)
    const product = top * b
    const carried = forgets ? 0 : carry
    const sum = product + carried
    const last = place === digitCount(a) - 1
    carry = Math.floor(sum / 10)
    const reading = `${top}かける${b}は ${product}。${carried ? `くりあげた ${carried}を たして ${sum}。` : ''}`
    const writing = `${sum % 10}を かいて…${forgets ? 'つぎ！' : `${carry} くりあげ！`}`
    const next = last ? `${sum}と かく！` : carry ? writing : 'つぎ！'
    digits.push({ digit: sum % 10, voice: reading + next, carry: !last && !forgets ? carry : 0 })
    if (last && carry) digits.push({ digit: carry, voice: `くりあげた ${carry}を かく。できた！`, carry: 0 })
  }
  return digits
}

/** 右の位から1列ずつ解く。mistake があると、その型のまちがいをする */
export function solveColumn(operator: Operator, a: number, b: number, mistake?: Mistake): Digit[] {
  switch (operator) {
    case '＋':
      return addColumns(a, b, mistake)
    case '－':
      return mistake === 'flip' ? subtractFlipped(a, b) : subtractColumns(a, b, mistake)
    case '×':
      return multiplyColumns(a, b, mistake)
  }
}

export const digitsToNumber = (digits: readonly Digit[]) =>
  digits.reduce((sum, { digit }, place) => sum + digit * 10 ** place, 0)

const calculate = (operator: Operator, a: number, b: number) =>
  operator === '＋' ? a + b : operator === '－' ? a - b : a * b

/** 一の位で、くり上がりかくり下がりが必ず起きる */
function needsCarry(operator: Operator, a: number, b: number) {
  if (operator === '＋') return digitAt(a, 0) + digitAt(b, 0) > 9
  if (operator === '－') return digitAt(a, 0) < digitAt(b, 0)
  return digitAt(a, 0) * b > 9
}

export function makeColumnQuestion(operator: Operator, mistake?: Mistake): ColumnQuestion {
  return redraw(() => {
    const a = operator === '×' ? int(23, 98) : int(301, 899)
    const b = operator === '×' ? int(3, 9) : int(125, Math.min(a - 60, 589))
    const answer = calculate(operator, a, b)
    if ((operator === '＋' && answer > 999) || (operator === '－' && answer < 100)) return null
    const good = solveColumn(operator, a, b)
    const pon = solveColumn(operator, a, b, mistake)
    // けた数がそろわないと、画面で並べて比べられない。まちがえても答えが合う数は出さない
    if (needsCarry(operator, a, b) && good.length === pon.length && (!mistake || digitsToNumber(pon) !== answer))
      return { form: 'column', operator, a, b, answer, good, pon }
    return null
  })
}
