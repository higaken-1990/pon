import { describe, expect, test } from 'vitest'
import { between, oldGame, oldLogic } from '../../test/old'
import { seeded } from '../lessons/random'
import { COURSES } from '../lessons'
import { expectFits, expectKnownKanji, expectSpeakable } from '../../test/rules'
import { pick } from '../lessons/random'
import type { ColumnQuestion, Operator } from '../lessons/types'
import { columnHint, columnNumber, columnOops, columnStory } from './column-lines'
import { FORMS, NEW_FORM_IDS, OLD_FORM_IDS, SNACKS } from './growth'
import {
  BOSS_LINES,
  bookText,
  COVER_MURMURS,
  CRACKING,
  EGG_MURMURS,
  gaugeText,
  LINES,
  MURMURS,
  POKE_REPLIES,
  SNACK_NAMES,
  SPEECH,
  THING_NAMES,
  unmetLabel,
} from './lines'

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

describe('せりふと品物に、前の版の物が残っている', () => {
  test('LINE・MUR・POKE', () => {
    const oldKey = (key: string) => Object.entries(OLD_KEYS).find(([name]) => name === key)?.[1] ?? key
    const renamed = Object.fromEntries(Object.entries(LINES).map(([key, lines]) => [oldKey(key), lines]))
    expect(Object.keys(renamed)).toEqual(Object.keys(oldGame.LINE))
    for (const [key, lines] of Object.entries(oldGame.LINE))
      expect(renamed[key]).toEqual(expect.arrayContaining([lines].flat()))
    expect(MURMURS).toEqual(expect.arrayContaining(oldGame.MUR))
    expect(POKE_REPLIES).toEqual(expect.arrayContaining(oldGame.POKE))
  })

  test('品物の名前と並び', () => {
    const names = [...between('const THINGS=[', '// 育ち方').matchAll(/T\('([^']+)'/g)].map((found) => found[1])
    expect(THING_NAMES).toEqual(names)
  })

  test('流れの中のせりふの文が、前の版にある', () => {
    const MARK = '◆'
    // 前の版には無い、増えたせりふ
    const NEW_LINES = ['drawFlower', 'biggerFlower', 'gotFlower', 'watchedOnly', 'toldUnclear', 'hungry', 'hatching']
    const EGG_AND_BOSS = [
      'readQuestion',
      'bossReads',
      'tapEgg',
      'bossCame',
      'bossShrank',
      'bossLeft',
      'bossBeaten',
      'bossWon',
      'lostStamp',
    ]
    for (const [name, line] of Object.entries(SPEECH)) {
      const text: string = typeof line === 'string' ? line : Reflect.apply(line, undefined, [MARK, MARK])
      // answered は円と個、newEgg は金のたまごの分かれを持つので、下で別に見る
      if (['answered', 'newEgg'].includes(name) || [...NEW_LINES, ...EGG_AND_BOSS].includes(name)) continue
      for (const piece of text.split(MARK).map((p) => p.trim())) expect(source, `${name}: ${piece}`).toContain(piece)
    }
    for (const piece of SPEECH.newEgg(MARK, false).split(MARK)) expect(source).toContain(piece.trim())
    expect(SPEECH.answered(12, true)).toBe('こたえは 12円')
    expect(SPEECH.answered(12, false)).toBe('こたえは 12こ')
    expect(source).toContain("`こたえは ${num(q.pon)}${q.yen?'円':'こ'}`")
  })

  test('決まった文は、声で読めて、1年生の漢字だけ', () => {
    for (const text of [
      ...Object.values(LINES).flat(),
      ...Object.values(BOSS_LINES).flat(),
      ...CRACKING,
      ...Object.values(SNACK_NAMES),
      SPEECH.readQuestion,
      SPEECH.bossReads,
      SPEECH.tapEgg(true),
      SPEECH.newEgg('ポン', true),
      SPEECH.bossCame,
      SPEECH.bossShrank,
      SPEECH.bossLeft(3),
      SPEECH.bossBeaten,
      ...MURMURS,
      ...COVER_MURMURS,
      ...EGG_MURMURS,
      ...POKE_REPLIES,
    ]) {
      expectSpeakable(text)
      expectKnownKanji(text, 1)
    }
  })
})

test('どのせりふも、前後の文とつなげて枠に入る。同じ文は2つ無い', () => {
  const claims = [SPEECH.answered(99999, true), SPEECH.heard, SPEECH.thought, SPEECH.wrote]
  const learned = Object.values(COURSES).flatMap(({ skills }) => skills.map(({ teaching }) => teaching.learned))
  const said = [
    ...LINES.retry.flatMap((line) => learned.map((name) => line.replace('@', name))),
    ...LINES.proud.flatMap((line) => claims.map((claim) => SPEECH.isItRight(line, claim))),
    ...LINES.caught.map(SPEECH.whatIsIt),
    ...LINES.askWhy.map((line) => `${SPEECH.thatsTheWord('basketball')} ${line}`),
    ...LINES.understood.map(SPEECH.rewriting),
    ...LINES.thanks.map(SPEECH.drawFlower),
    ...LINES.leaveIt.map(SPEECH.lookElsewhere),
    ...LINES.goodbye,
    ...MURMURS,
    ...COVER_MURMURS,
    ...EGG_MURMURS,
    ...POKE_REPLIES,
  ]
  for (const text of said) expectFits('せりふ', text)
  for (const line of LINES.retry) expect(line).toContain('「@」')
  const all = [...Object.values(LINES).flat(), ...MURMURS, ...COVER_MURMURS, ...EGG_MURMURS, ...POKE_REPLIES]
  expect(new Set(all).size).toBe(all.length)
})

describe('図鑑の文', () => {
  test('会うまでは名前を言わずに行き方だけ。会えば、育った時のせりふ', () => {
    for (const form of NEW_FORM_IDS) {
      const hint = bookText(form, [])
      expectSpeakable(hint)
      expectKnownKanji(hint, 1)
      expect(hint).not.toContain(FORMS[form].name)
      expect(bookText(form, [form])).toBe(FORMS[form].line)
    }
  })

  test('おやつの絵が出るのは、おやつで決まる5つだけ', () => {
    const labels = NEW_FORM_IDS.map(unmetLabel).filter((label) => typeof label === 'object')
    expect(labels).toEqual(SNACKS.map((snack) => ({ snack })))
    expect(unmetLabel('kirekawa')).toBe('？？？')
    expect(unmetLabel('amiryu')).toBe('おやだまに かつ')
    expect(unmetLabel('shirohata')).toBe('おやだまに まける')
  })

  test('前の育ち方の姿は、会った時のせりふが前の版と同じ', () => {
    for (const form of OLD_FORM_IDS)
      expect(bookText(form, [form])).toBe(oldGame.FORM[form].line || 'たまごから うまれたよ！')
  })
})

test('次に起きることを、1行で言う', () => {
  expect(gaugeText({ next: 'grow', remaining: 3 })).toBe('あと 3かいで そだつ')
  expect(gaugeText({ next: 'boss', remaining: 7 })).toBe('あと 7かいで おやだま')
  expect(gaugeText({ next: 'fight' })).toBe('おやだまが まってる！')
  expect(gaugeText({ next: 'egg' })).toBe('たまごが まってる！')
  expect(gaugeText({ next: 'nothing' })).toBe('さいごまで そだった！')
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
