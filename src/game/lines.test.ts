import { describe, expect, test } from 'vitest'
import { between, oldGame, oldLogic } from '../../test/old'
import { seeded } from '../lessons/random'
import { expectKnownKanji, expectSpeakable } from '../../test/rules'
import { int, pick } from '../lessons/random'
import type { ColumnQuestion, Operator } from '../lessons/types'
import { columnHint, columnNumber, columnOops, columnStory } from './column-lines'
import { FORM_IDS } from './growth'
import { bookText, LINES, MURMURS, POKE_REPLIES, snackFor, SPEECH, THING_NAMES, unmetLabel } from './lines'

const OLD_KEYS = {
  help: 'hi',
  why: 'why',
  retry: 'quick',
  proud: 'ask',
  caught: 'found',
  askWhy: 'why2',
  understood: 'got',
  thanks: 'done',
  excuse: 'fail',
  leaveIt: 'fine',
  goodbye: 'bye',
} as const

const source = between('<script>', '</script>')

describe('せりふと品物が前の版と同じ', () => {
  test('LINE・MUR・POKE', () => {
    const oldKey = (key: string) => Object.entries(OLD_KEYS).find(([name]) => name === key)?.[1] ?? key
    const renamed = Object.fromEntries(Object.entries(LINES).map(([key, lines]) => [oldKey(key), lines]))
    expect(renamed).toEqual(oldGame.LINE)
    expect(Object.keys(renamed)).toEqual(Object.keys(oldGame.LINE))
    expect(MURMURS).toEqual(oldGame.MUR)
    expect(POKE_REPLIES).toEqual(oldGame.POKE)
  })

  test('品物の名前と並び', () => {
    const names = [...between('const THINGS=[', '// 育ち方').matchAll(/T\('([^']+)'/g)].map((found) => found[1])
    expect(THING_NAMES).toEqual(names)
  })

  test('流れの中のせりふの文が、前の版にある', () => {
    const MARK = '◆'
    // 前の版には無い、増えたせりふ
    const NEW_LINES = ['drawFlower', 'biggerFlower', 'gotFlower', 'watchedOnly', 'toldUnclear']
    for (const [name, line] of Object.entries(SPEECH)) {
      const text: string = typeof line === 'string' ? line : Reflect.apply(line, undefined, [MARK, MARK])
      // answered は円と個の分かれを持つので、下で別に見る
      if (name === 'answered' || NEW_LINES.includes(name)) continue
      for (const piece of text.split(MARK).map((p) => p.trim())) expect(source, `${name}: ${piece}`).toContain(piece)
    }
    expect(SPEECH.answered(12, true)).toBe('こたえは 12円')
    expect(SPEECH.answered(12, false)).toBe('こたえは 12こ')
    expect(source).toContain("`こたえは ${num(q.pon)}${q.yen?'円':'こ'}`")
  })

  test('決まった文は、声で読めて、1年生の漢字だけ', () => {
    for (const text of [...Object.values(LINES).flat(), ...MURMURS, ...POKE_REPLIES]) {
      expectSpeakable(text)
      expectKnownKanji(text, 1)
    }
  })
})

test('図鑑の文が、前の版と同じ', () => {
  const zukan = new Function(
    'FORM',
    'LAST',
    'child',
    `const snackOf=${between('snackOf=', ';\n')};const tip=${between('const tip=', ';\nlet zs')};return{snackOf,tip}`,
  )(oldGame.FORM, oldGame.LAST, oldGame.child)
  for (let seed = 0; seed < 100; seed++) {
    const met = seeded(seed, () => FORM_IDS.filter(() => int(0, 1) === 1))
    for (const form of FORM_IDS) {
      const old = met.includes(form)
        ? oldGame.FORM[form].line || 'たまごから うまれたよ！'
        : zukan.tip(form, { got: met })
      expect(bookText(form, met), `${form} 種${seed}`).toBe(old)
    }
  }
  for (const form of FORM_IDS) {
    const { how, lv, from } = oldGame.FORM[form]
    if (from) expect(snackFor(form) === 'fish' ? 0 : 1).toBe(zukan.snackOf(form))
    const old =
      how ||
      (form === 'uchu'
        ? '6しゅるい そろうと…？'
        : lv === 2
          ? { snack: zukan.snackOf(form) ? 'takoyaki' : 'fish' }
          : '？？？')
    expect(unmetLabel(form)).toEqual(old)
  }
})

describe('筆算の話・結末・ヒント', () => {
  const oldTalk = new Function(
    'q',
    'thing',
    'hit',
    'num',
    'len',
    'dg',
    `const oops=${between('const oops=', '\n')}
function hint${between('function hint', 'function digit')}
return{oops,hint}`,
  )
  const oldStory = new Function(`return ${between('const STORY=', ';\nconst PICK')}`)()
  const num = (cells: { d: number }[]) => cells.reduce((sum, cell, i) => sum + cell.d * 10 ** i, 0)
  const len = (n: number) => String(n).length
  const dg = (n: number, i: number) => Math.floor(n / 10 ** i) % 10
  const KINDS = [
    ['＋', 'carry'],
    ['－', 'flip'],
    ['－', 'borrow'],
    ['×', 'mul'],
  ] as const

  function question(operator: Operator, bug: string) {
    const made = oldLogic.make(operator, bug)
    const digits = (cells: { d: number; s: string; k: number }[]) =>
      cells.map((c) => ({ digit: c.d, voice: c.s, carry: c.k }))
    const q: ColumnQuestion = {
      form: 'column',
      operator,
      a: made.a,
      b: made.b,
      answer: made.ans,
      good: digits(made.good),
      pon: digits(made.pon),
    }
    return { made, q }
  }

  test('前の版と同じ', () => {
    for (let seed = 0; seed < 1500; seed++) {
      const [operator, bug] = KINDS[seed % 4] ?? KINDS[0]
      const { made, q } = seeded(seed, () => question(operator, bug))
      const thing = seeded(seed, () => pick(THING_NAMES))
      for (const yen of [false, true]) {
        const place = seed % q.pon.length
        const old = oldTalk({ ...made, yen }, { n: thing }, place, num, len, dg)
        expect(columnOops(q, thing, yen), `種${seed}`).toBe(old.oops())
        expect(columnHint(q, place), `種${seed}`).toBe(old.hint())
      }
      expect(columnNumber(q.good)).toBe(q.answer)
    }
  })

  test('話の選び方が前の版と同じ', () => {
    const choose = new Function('T', 'q', 'thing', 'STORY', `q.yen=${between('q.yen=', '}\n')};return q`)
    const seen = new Set<string>()
    for (let seed = 0; seed < 200; seed++) {
      const [operator, bug] = KINDS[seed % 4] ?? KINDS[0]
      const { made, q } = seeded(seed, () => question(operator, bug))
      const old = seeded(seed, () => choose({ op: operator }, { ...made }, { n: 'ドーナツ' }, oldStory))
      const story = seeded(seed, () => columnStory(q, 'ドーナツ'))
      expect(story, `種${seed}`).toEqual({ story: old.story, priceInYen: old.yen })
      seen.add(story.story.replace(/\d+/g, ''))
    }
    expect(seen.size).toBe(6)
  })
})
