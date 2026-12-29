import { describe, expect, test } from 'vitest'
import { expectKnownKanji, expectSpeakable } from '../../test/rules'
import { oldGame } from '../../test/old'
import { seeded } from '../lessons/random'
import {
  beatBoss,
  BOSS_FORMS,
  canFightBoss,
  canHatchEgg,
  changeForm,
  countHelp,
  formAfterSnack,
  FORMS,
  gaugeOf,
  hatch,
  isEarly,
  isFormId,
  isWaitingEgg,
  layEgg,
  lookOf,
  NEW_FORM_IDS,
  newProgress,
  nextGrowth,
  OLD_FORM_IDS,
  SNACKS,
  type CourseProgress,
  type FormId,
} from './growth'

const at = (form: CourseProgress['form'], more: Partial<CourseProgress> = {}): CourseProgress => ({
  ...newProgress(),
  known: ['tasu'],
  form,
  ...more,
})
const idsAt = (level: unknown) => NEW_FORM_IDS.filter((id) => FORMS[id].level === level)
const BABIES = idsAt(0)

describe('姿', () => {
  test('新しい姿は31。段ごとの数', () => {
    expect(NEW_FORM_IDS).toHaveLength(31)
    expect(new Set(Object.values(FORMS).map(({ name }) => name)).size).toBe(31 + 19)
    // さいごの段は、ボス限定の6つと、はなまるポン
    expect([0, 1, 2, 3, 'lost'].map((level) => idsAt(level).length)).toEqual([5, 6, 12, 7, 1])
    expect(BOSS_FORMS).toHaveLength(6)
    expect(NEW_FORM_IDS.filter(isEarly)).toHaveLength(6)
  })

  test('前の育ち方の19の姿は、名前もせりふも並びも前の版のまま', () => {
    const before = Object.entries(oldGame.FORM as Record<string, { name: string; line?: string }>)
    expect(OLD_FORM_IDS.map((id) => [id, FORMS[id].name, FORMS[id].line])).toEqual(
      before.map(([id, { name, line }]) => [id, name, line ?? 'たまごから うまれたよ！']),
    )
  })

  test('名前とせりふは、声で読めて、1年生の漢字だけ', () => {
    for (const { name, line } of Object.values(FORMS))
      for (const text of [name, line]) {
        expectSpeakable(text)
        expectKnownKanji(text, 1)
      }
  })

  test('姿の名前ではないもの', () => {
    for (const value of ['toString', '__proto__', '', 1, null, 'egg', ['ami']]) expect(isFormId(value)).toBe(false)
  })
})

describe('育ち方', () => {
  test('どの顔からでも、おやつでどの家族にもなれる。ミシェイラだけは、いつもキレかわ', () => {
    const firsts = ['ami', 'ushiromae', 'kuchi', 'kakimachi', 'keshikasu']
    for (const baby of BABIES)
      expect(SNACKS.map((snack) => formAfterSnack(baby, snack))).toEqual(
        baby === 'michella' ? firsts.map(() => 'kirekawa') : firsts,
      )
  })

  test('おやつは2回、分かれ道は15回。1回足りないと育たない', () => {
    expect(nextGrowth(at('sakasa', { growth: 1 }))).toEqual({ type: 'none' })
    expect(nextGrowth(at('sakasa', { growth: 2 }))).toEqual({ type: 'chooseSnack' })
    expect(nextGrowth(at('ami', { growth: 14 }))).toEqual({ type: 'none' })
    expect(nextGrowth(at('ami', { growth: 15 }))).toEqual({ type: 'grow', form: 'tebukuro' })
  })

  test('分かれ道は、書いている途中で5回止めたか。まちがえた数では決まらない', () => {
    expect(nextGrowth(at('ami', { growth: 15, earlyStops: 4 }))).toEqual({ type: 'grow', form: 'tebukuro' })
    expect(nextGrowth(at('ami', { growth: 15, earlyStops: 5 }))).toEqual({ type: 'grow', form: 'nagaashi' })
  })

  test('分かれた後、さいごの姿、たまご、前の姿は、回数では育たない', () => {
    for (const form of ['tebukuro', 'amiryu', 'hanamaru', 'megane', 'egg'] as const)
      expect(nextGrowth(at(form, { growth: 99, earlyStops: 9 }))).toEqual({ type: 'none' })
  })

  test('見ていただけなら数えない', () => {
    expect(countHelp(at('ami'), false)).toEqual(at('ami'))
    expect(countHelp(at('ami'), true)).toMatchObject({ helped: 1, growth: 1 })
  })

  test('はなまるポンのほかは、全部の姿に行ける', () => {
    const reached = new Set<FormId>(['shirohata'])
    for (const baby of BABIES)
      for (const snack of SNACKS)
        for (const earlyStops of [0, 5]) {
          const first = formAfterSnack(baby, snack)
          const next = nextGrowth(at(first, { growth: 15, earlyStops }))
          if (next.type !== 'grow') throw new Error('育たない')
          const last = beatBoss(at(next.form))
          for (const form of [baby, first, next.form, last.form]) if (form !== 'egg') reached.add(form)
        }
    expect(NEW_FORM_IDS.filter((id) => !reached.has(id))).toEqual(['hanamaru'])
  })

  test('姿が変わると図鑑に1回だけ載る', () => {
    const once = changeForm(at('sakasa', { met: ['sakasa'] }), 'ami')
    expect(once.met).toEqual(['sakasa', 'ami'])
    expect(changeForm(once, 'ami').met).toEqual(['sakasa', 'ami'])
  })
})

describe('親玉', () => {
  test('前に勝ってから50回教えると来る', () => {
    expect(canFightBoss(at('tebukuro', { helped: 49 }))).toBe(false)
    expect(canFightBoss(at('tebukuro', { helped: 50 }))).toBe(true)
    expect(canFightBoss(at('tebukuro', { helped: 109, beatenAt: 60 }))).toBe(false)
    expect(canFightBoss(at('tebukuro', { helped: 110, beatenAt: 60 }))).toBe(true)
  })

  test('家族が決まる前、もう勝った姿、教え終わった種類が無い時は来ない', () => {
    for (const form of ['egg', 'sakasa', 'amiryu', 'hanamaru', 'megane'] as const)
      expect(canFightBoss(at(form, { helped: 99 })), form).toBe(false)
    expect(canFightBoss(at('ami', { helped: 99, known: [] }))).toBe(false)
  })

  test('勝つと、その家族のボス限定の姿になり、次の親玉まで数えなおす', () => {
    const won = beatBoss(at('nagaashi', { helped: 70 }))
    expect(won).toMatchObject({ form: 'amiryu', beatenAt: 70, met: ['amiryu'] })
    // はじめの姿のままでも勝てる
    expect(beatBoss(at('kirekawa', { helped: 50 })).form).toBe('aurora')
  })
})

describe('たまご', () => {
  test('分かれた後と、さいごの姿だけ、むかえられる', () => {
    const able = [...NEW_FORM_IDS, ...OLD_FORM_IDS].filter((form) => canHatchEgg(at(form)))
    expect(able).toEqual(
      NEW_FORM_IDS.filter((id) => id === 'hanamaru' || idsAt(2).includes(id) || BOSS_FORMS.includes(id)),
    )
    expect(canHatchEgg(at('egg'))).toBe(false)
  })

  test('育つ回数だけ0に戻り、助けた数・教えた種類・図鑑・親玉の数えは残る', () => {
    const before = at('amiryu', { helped: 70, growth: 30, earlyStops: 6, beatenAt: 60, met: ['ami', 'amiryu'] })
    expect(layEgg(before)).toEqual({ ...before, form: 'egg', growth: 0, earlyStops: 0 })
  })

  test('まだ会っていない顔から先に生まれる。5回で全部そろう', () => {
    for (let seed = 0; seed < 50; seed++) {
      const done = seeded(seed, () => BABIES.reduce((progress) => hatch(layEgg(progress)), newProgress()))
      expect(done.met.toSorted()).toEqual(BABIES.toSorted())
      expect(BABIES).toContain(seeded(seed, () => hatch(done)).form)
    }
  })

  test('ボス限定の6つがそろうと、次は、はなまるポン。1度だけ', () => {
    const almost = at('egg', { met: BOSS_FORMS.slice(1) })
    expect(lookOf(almost)).toBe('egg')
    expect(lookOf(at('egg', { met: BOSS_FORMS }))).toBe('gold-egg')
    expect(lookOf(at('amiryu', { met: BOSS_FORMS }))).toBe('amiryu')
    expect(BABIES).toContain(hatch(almost).form)
    const secret = hatch(at('egg', { met: BOSS_FORMS }))
    expect(secret.form).toBe('hanamaru')
    expect(lookOf(layEgg(secret))).toBe('egg')
    expect(BABIES).toContain(hatch(layEgg(secret)).form)
  })

  test('たまごと、前の育ち方の姿は、たまごをかえす所から', () => {
    expect(isWaitingEgg(newProgress())).toBe(true)
    for (const form of OLD_FORM_IDS) expect(isWaitingEgg(at(form))).toBe(true)
    for (const form of NEW_FORM_IDS) expect(isWaitingEgg(at(form))).toBe(false)
  })
})

test('次に起きることと、それまでの回数', () => {
  expect(gaugeOf(newProgress())).toEqual({ next: 'egg' })
  expect(gaugeOf(at('sakasa'))).toEqual({ next: 'grow', remaining: 2 })
  expect(gaugeOf(at('ami', { growth: 5, helped: 5 }))).toEqual({ next: 'grow', remaining: 10 })
  expect(gaugeOf(at('tebukuro', { helped: 20 }))).toEqual({ next: 'boss', remaining: 30 })
  expect(gaugeOf(at('ami', { helped: 50 }))).toEqual({ next: 'fight' })
  expect(gaugeOf(at('amiryu', { helped: 99 }))).toEqual({ next: 'nothing' })
})
