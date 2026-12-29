import { describe, expect, test } from 'vitest'
import { expectKnownKanji, expectSpeakable } from '../../test/rules'
import { between, oldGame } from '../../test/old'
import { seeded } from '../../test/seeded'
import { int, pick, take } from '../lessons/random'
import {
  FINAL_FORMS,
  FORMS,
  FORM_IDS,
  canHatchEgg,
  changeForm,
  childForms,
  countHelp,
  formAfterSnack,
  growthGauge,
  hatchEgg,
  isFormId,
  newProgress,
  nextGrowth,
  type CourseProgress,
  type Snack,
} from './growth'
import { oldPlay, type OldState } from './old-play'

const toOldState = (p: CourseProgress): OldState => ({
  known: [...p.known],
  saved: p.helped,
  n: p.growth,
  f: p.earlyStops,
  p: p.pokes,
  form: p.form,
  got: [...p.met],
})

const randomProgress = (): CourseProgress => ({
  known: [],
  helped: int(0, 60),
  growth: int(0, 20),
  earlyStops: int(0, 2),
  pokes: int(0, 8),
  form: pick(FORM_IDS),
  met: pick([take(FORM_IDS, int(0, 19)), [...FINAL_FORMS, ...take(FORM_IDS, 2)], [...FINAL_FORMS, 'uchu' as const]]),
})

const reachable = (form: (typeof FORM_IDS)[number]): string[] => [form, ...childForms(form).flatMap(reachable)]

describe('19の姿', () => {
  test('段・前の姿・名前・行き方・せりふ・並びが前の版と同じ', () => {
    const oldForms: Record<string, Record<string, unknown>> = oldGame.FORM
    const before = Object.entries(oldForms).map(([id, { lv, from, name, how, line, ex }]) => [
      id,
      { level: lv, from, name, how, line, hidden: ex && true },
    ])
    const after = FORM_IDS.map((id) => [
      id,
      { from: undefined, how: undefined, line: undefined, hidden: undefined, ...FORMS[id] },
    ])
    expect(after).toStrictEqual(before)
    expect(Object.keys(FORMS)).toEqual([...FORM_IDS])
    expect(FINAL_FORMS).toEqual(oldGame.LAST)
  })

  test('最初の姿から、うちゅうポン以外の全部に行ける', () => {
    expect([...reachable('chibi'), ...reachable('yurukawa'), 'uchu'].sort()).toEqual([...FORM_IDS].sort())
    expect(FORMS.dekakawa.level).toBe(FORMS.yurukawa.level + 1)
  })

  test('前の姿は1段下。分かれ道の数', () => {
    expect(childForms('chibi')).toHaveLength(3)
    for (const id of FORM_IDS) {
      const { from, level } = FORMS[id]
      if (from) expect(FORMS[from].level).toBe(level - 1)
      if (level === 1) expect(childForms(id)).toHaveLength(2)
      if (level === 2) expect(childForms(id)).toHaveLength(1)
    }
    expect(FINAL_FORMS).toHaveLength(6)
    expect(FINAL_FORMS).not.toContain('dekakawa')
    expect(FINAL_FORMS).not.toContain('uchu')
  })

  test('名前とせりふは、声で読めて、1年生の漢字だけ', () => {
    for (const { name, how = '', line = '' } of Object.values(FORMS)) {
      for (const text of [name, how, line]) {
        expectSpeakable(text)
        expectKnownKanji(text, 1)
      }
    }
  })

  test('姿の名前ではないもの', () => {
    for (const value of ['toString', '__proto__', '', 1, null, ['megane']]) expect(isFormId(value)).toBe(false)
  })
})

describe('次の姿の決まり', () => {
  test('おやつの3つの先', () => {
    for (const form of childForms('chibi')) {
      expect(formAfterSnack(form, 'costume')).toBe('yurukawa')
      expect(new Set((['fish', 'takoyaki', 'costume'] as const).map((s) => formAfterSnack(form, s))).size).toBe(3)
    }
    const snacks: readonly Snack[] = ['fish', 'takoyaki', 'costume']
    for (const form of childForms('chibi'))
      snacks.forEach((snack, index) => expect(formAfterSnack(form, snack)).toBe(oldGame.child(form, index)))
    expect(() => formAfterSnack('maho', 'fish')).toThrow('maho')
  })

  test('助けた後の育ち方が、前の版と同じ', async () => {
    const seen = new Set<string>()
    for (let seed = 0; seed < 1500; seed++) {
      const { progress, byChild } = seeded(seed, () => ({ progress: randomProgress(), byChild: int(0, 4) > 0 }))
      const state = toOldState(progress)
      const before = await oldPlay(state, byChild).done()
      const counted = countHelp(progress, byChild)
      const next = nextGrowth(counted, byChild)
      const after = next.type === 'grow' ? next.form : next.type === 'chooseSnack' ? 'snack' : undefined
      expect({ after, helped: counted.helped, growth: counted.growth }, `種${seed}`).toEqual({
        after: before,
        helped: state.saved,
        growth: state.n,
      })
      seen.add(String(after))
    }
    // さいごの段の6つと dekakawa を含め、行き先が一通り出ている
    expect([...seen]).toEqual(expect.arrayContaining(['snack', 'megane', 'hachi', 'hoppe', 'dekakawa', 'maho']))
  })

  test('ちょうどの回数で育つ。1回足りないと育たない', () => {
    for (const [form, need] of [
      ['chibi', 2],
      ['megane', 8],
      ['hakase', 15],
    ] as const) {
      const at = { ...newProgress(), form, growth: need }
      expect(nextGrowth(at, true).type).not.toBe('none')
      expect(nextGrowth({ ...at, growth: need - 1 }, true).type).toBe('none')
    }
  })

  test('つつく回数は5回から', () => {
    const base = { ...newProgress(), growth: 2, earlyStops: 1 }
    expect(nextGrowth({ ...base, pokes: 4 }, true)).toEqual({ type: 'grow', form: 'hachi' })
    expect(nextGrowth({ ...base, pokes: 5 }, true)).toEqual({ type: 'grow', form: 'hoppe' })
  })

  test('たまごが、前の版と同じ', async () => {
    const kinds = new Set<string>()
    for (let seed = 0; seed < 600; seed++) {
      const progress = seeded(seed, randomProgress)
      const state = toOldState(progress)
      await oldPlay(state, true).egg()
      const after = hatchEgg(progress)
      expect(toOldState(after), `種${seed}`).toEqual(state)
      kinds.add(after.form)
    }
    expect([...kinds].sort()).toEqual(['chibi', 'uchu'])
  })

  test('姿が変わると図鑑に1回だけ載る', () => {
    const once = changeForm(newProgress(), 'megane')
    expect(once.met).toEqual(['chibi', 'megane'])
    expect(changeForm(once, 'megane').met).toEqual(['chibi', 'megane'])
  })

  test('たまごは、さいごの段だけ', () => {
    for (const form of FORM_IDS) expect(canHatchEgg({ ...newProgress(), form })).toBe(FORMS[form].level > 2)
  })

  test('育つまでのゲージが、前の版と同じ', () => {
    for (const form of FORM_IDS)
      for (let growth = 0; growth < 20; growth++) {
        const progress = { ...newProgress(), form, growth }
        const { innerHTML } = oldPlay(toOldState(progress), true).gauge()
        const { remaining, ratio } = growthGauge(progress)
        expect(`<i style="--p:${ratio * 100}%"></i>${remaining === null ? 'MAX' : 'あと' + remaining}`).toBe(innerHTML)
      }
    expect(between('function gauge', '\n')).toContain('NEED')
  })
})
