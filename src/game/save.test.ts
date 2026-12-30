import { afterEach, describe, expect, test, vi } from 'vitest'
import { between, oldGame } from '../../test/old'
import { seeded } from '../lessons/random'
import { COURSES as LESSONS } from '../lessons'
import { int, pick, take } from '../lessons/random'
import type { CourseId } from '../lessons/types'
import { NEW_FORM_IDS, newProgress, OLD_FORM_IDS } from './growth'

const FORM_IDS = [...NEW_FORM_IDS, ...OLD_FORM_IDS]
import {
  forPaper,
  loadSaveData,
  newSaveData,
  parseSaveData,
  serializeSaveData,
  storeSaveData,
  type SavedQuestion,
  type SaveData,
  type SkillIds,
} from './save'

const teach: Record<string, { g?: number | string }> = oldGame.TEACH
const idsOf = (course: string) => Object.keys(teach).filter((id) => String(teach[id]?.g ?? 3) === course)
const SKILLS: SkillIds = { '1': idsOf('1'), '3': idsOf('3'), k1: idsOf('k1'), k3: idsOf('k3'), e3: idsOf('e3') }
const ALL_SKILLS = Object.values(SKILLS).flat()
const COURSES: readonly CourseId[] = ['1', '3', 'k1', 'k3', 'e3']

// 前の版が、開いた時に作る DB をそのまま動かす
const oldDatabase = new Function(
  'localStorage',
  'fresh',
  'load',
  'TEACH',
  `const COURSE={1:1,3:1,k1:1,k3:1,e3:1},num0=x=>Number.isInteger(x)&&x>=0?x:0;const loadLog=${between('const loadLog=', '\n')}
let DB${between('let DB', '\n')}
return DB`,
)
const openWithOld = (text: string | null): Record<string, unknown> =>
  oldDatabase({ getItem: () => text }, oldGame.fresh, oldGame.load, oldGame.TEACH)

type OldCourse = { known: string[]; saved: number; n: number; f: number; form: string; got: string[] }
const oldCourse = (text: string | null, id: CourseId) => openWithOld(text)[id] as OldCourse
/** 前の版が読んだ宿題の記録と教科 */
const oldRest = (text: string | null) => {
  const { log, ko = 0 } = openWithOld(text)
  return JSON.stringify({ ko, log })
}
const restOf = (text: string) => {
  const { log, ko } = JSON.parse(text)
  return JSON.stringify({ ko, log })
}

const junk = (): unknown => pick([null, 0, -3, 2.5, 7, '', 'x', 'mul', true, false, [], {}, [1, 2], { a: 1 }])
const maybe = (value: () => unknown) => pick([value, value, value, junk, () => undefined])()
const some = <T>(items: readonly T[]) => take(items, int(0, Math.min(5, items.length)))

const randomCourse = (course: CourseId) => ({
  known: maybe(() => [...some(SKILLS[course]), ...some(ALL_SKILLS), ...some(['なぞ', SKILLS[course][0]])]),
  saved: maybe(() => int(-2, 60)),
  n: maybe(() => int(-2, 20)),
  f: maybe(() => int(0, 3)),
  p: maybe(() => int(0, 9)),
  b: maybe(() => int(0, 60)),
  form: maybe(() => pick([...FORM_IDS, 'なぞ'])),
  got: maybe(() => [...some(FORM_IDS), ...some([...FORM_IDS, 'なぞ'])]),
})

const randomQuestion = () =>
  maybe(() => ({ n: 'ドーナツ', story: '<b>あ</b>', good: maybe(() => [{ d: 1 }]), pon: maybe(() => []), bad: 0 }))
const randomEntry = () =>
  maybe(() => ({
    k: maybe(() => pick([...ALL_SKILLS, 'なぞ'])),
    c: maybe(() => pick([...COURSES, '9'])),
    r: maybe(() => int(0, 1)),
    q: int(0, 3) > 0 ? randomQuestion() : undefined,
  }))
const randomLog = () =>
  maybe(() => ({
    d: maybe(() => '2026-12-28'),
    t: maybe(() => int(0, 1e9)),
    ms: maybe(() => int(-9, 1e6)),
    q: maybe(() => Array.from({ length: int(0, 8) }, randomEntry)),
  }))

/** 今の形・前の {known, saved} の形・その前の {known, solo}・こわれたもの */
function randomRecord(): string | null {
  const current = () => ({
    ...Object.fromEntries(COURSES.map((id) => [id, maybe(() => randomCourse(id))])),
    ko: maybe(() => pick([0, 1, 2, 3, '1'])),
    log: randomLog(),
  })
  const older = () => ({
    known: maybe(() => [...some(SKILLS['3']), ...some(ALL_SKILLS)]),
    [pick(['saved', 'saved', 'solo'])]: maybe(() => int(-2, 60)),
  })
  const text = JSON.stringify(pick([current, current, current, older, junk])())
  return pick([text, text, text, text, text, text, text, text, text, null, text?.slice(0, -2) ?? '{']) ?? null
}

describe('前の版の記録を、何も無くさずに読める', () => {
  test('種つきの乱数で作った 3000通り。書いた物は、前の版に戻しても読める', () => {
    const shapes = { current: 0, older: 0, logged: 0, broken: 0 }
    for (let seed = 0; seed < 3000; seed++) {
      const text = seeded(seed, randomRecord)
      const data = parseSaveData(text, SKILLS)
      const written = serializeSaveData(data)
      for (const id of COURSES) {
        const { known, helped, growth, earlyStops, met } = data.courses[id]
        const before = oldCourse(text, id)
        expect({ known, helped }, `種${seed} ${id}: ${text}`).toEqual({ known: before.known, helped: before.saved })
        const after = oldCourse(written, id)
        expect(after).toMatchObject({ known, saved: helped, n: growth, f: earlyStops })
        // 前の版が知っている姿は、行って戻っても図鑑に残る
        for (const form of met) if (OLD_FORM_IDS.some((old) => old === form)) expect(after.got).toContain(form)
      }
      expect(restOf(written), `種${seed}`).toBe(oldRest(text))
      expect(oldRest(written), `種${seed}`).toBe(restOf(written))
      expect(parseSaveData(written, SKILLS)).toEqual(data)
      if (data.courses['1'].helped > 0) shapes.current++
      if (text?.startsWith('{"known"')) shapes.older++
      if (data.log?.entries.length) shapes.logged++
      if (written === serializeSaveData(newSaveData())) shapes.broken++
    }
    for (const found of Object.values(shapes)) expect(found).toBeGreaterThan(100)
  })

  test('集めた姿も、育てている途中の姿も、そのまま持ってくる', () => {
    const got = ['chibi', 'hoppe', 'yude']
    const course = { known: ['tasu'], saved: 9, n: 4, f: 1, p: 2, form: 'yude', got }
    expect(parseSaveData(JSON.stringify({ 1: course }), SKILLS).courses['1']).toEqual({
      known: ['tasu'],
      helped: 9,
      growth: 4,
      earlyStops: 1,
      beatenAt: 0,
      form: 'yude',
      met: got,
    })
  })

  test('まだ遊んでいないコースは、たまごから', () => {
    const fresh = { known: [], saved: 0, n: 0, f: 0, p: 0, form: 'chibi', got: ['chibi'] }
    expect(parseSaveData(JSON.stringify({ 1: fresh }), SKILLS).courses['1']).toEqual(newProgress())
  })

  test('saved が無い記録は、教え終わった数を助けた数にする', () => {
    const data = parseSaveData(JSON.stringify({ known: ['mul', 'clock'] }), SKILLS)
    expect(data.courses['3'].helped).toBe(2)
    expect(data.courses['1']).toEqual(newProgress())
  })

  test('こわれた記録でも始められる。姿の名前ではない form は使わない', () => {
    for (const course of [null, 5, 'x', { got: 5, form: 'なぞ', n: -3 }, { got: ['なぞ'], known: 7, form: 'toString' }])
      expect(parseSaveData(JSON.stringify({ 1: course }), SKILLS).courses['1']).toEqual(newProgress())
    for (const text of [null, '', '{', 'null', '0'])
      expect(parseSaveData(text, SKILLS)).toEqual({ courses: newSaveData().courses, subject: 'sansu' })
  })

  test('親玉に勝った時の数が、助けた数より多い記録は、親玉が来なくなるので直す', () => {
    const course = { known: ['tasu'], saved: 9, form: 'ami', got: ['ami'], b: 500 }
    expect(parseSaveData(JSON.stringify({ 1: course }), SKILLS).courses['1'].beatenAt).toBe(9)
  })

  test('今の版の記録を、そのままの文字列で書き戻す', () => {
    const course = { known: ['tasu'], saved: 60, n: 4, f: 1, p: 0, b: 50, form: 'amiryu', got: ['hoppe', 'amiryu'] }
    const fresh = { known: [], saved: 0, n: 0, f: 0, p: 0, b: 0, form: 'egg', got: [] }
    const entry = { k: 'mul', c: '3', r: 1, q: { story: '<b>あ</b>', good: [], pon: [], extra: 1 } }
    const text = JSON.stringify({
      1: course,
      3: fresh,
      k1: fresh,
      k3: fresh,
      e3: fresh,
      ko: 2,
      log: { d: '2026-12-28', t: 5, ms: 6, q: [entry] },
    })
    const data = parseSaveData(text, SKILLS)
    expect(data.subject).toBe('eigo')
    expect(data.log?.entries).toEqual([entry])
    expect(serializeSaveData(data)).toBe(text)
  })

  test('こわれた宿題の記録は、その1問だけ捨てる', () => {
    const good = { k: 'mul', c: '3', r: 1, q: { good: [], pon: [] } }
    const bare = { k: 'mul', c: '3', r: 0 }
    const q = [good, null, { k: 'なぞ', c: '3' }, { k: 'mul', c: '9' }, { k: 'mul', c: '3', q: {} }, bare]
    const text = (log: unknown) => JSON.stringify({ log })
    expect(parseSaveData(text({ d: '2026-12-28', t: 1, ms: -5, q }), SKILLS).log).toEqual({
      date: '2026-12-28',
      startedAt: 1,
      playedMs: 0,
      entries: [good, bare],
    })
    for (const log of [null, 5, 'x', {}, { d: 1, q: [] }, { d: '2026-12-28', q: 5 }])
      expect(parseSaveData(text(log), SKILLS)).not.toHaveProperty('log')
  })
})

describe('紙の1問 v', () => {
  const read = (entry: unknown) => {
    const text = JSON.stringify({ log: { d: '2026-12-28', t: 1, ms: 2, q: [entry] } })
    return parseSaveData(text, SKILLS).log?.entries
  }
  const line = { text: 'あ', voice: 'あ' }
  const thinking = {
    form: 'thinking',
    layout: 'rows',
    story: 'おはなし',
    good: [line],
    pon: [line],
    wrongAt: 0,
    choices: ['あ'],
    hint: 'ヒント',
    oops: 'やらかし',
  }
  const column = {
    form: 'column',
    operator: '＋',
    a: 19,
    b: 2,
    answer: 21,
    good: [{ digit: 1, voice: 'いち', carry: 1 }],
    pon: [{ digit: 1, voice: 'いち', carry: 0 }],
  }
  const v = { thing: 'ドーナツ', story: 'おはなし', reason: 'わけ', question: thinking }
  const q = { n: 'ドーナツ', good: [], pon: [], extra: '<b>あ</b>' }

  test('出題できる問題は、どれもそのまま読み戻せる', () => {
    for (const course of Object.values(LESSONS))
      for (const skill of course.skills)
        for (let seed = 0; seed < 40; seed++) {
          const question = seeded(seed, () => skill.make('ドーナツ'))
          const written: SavedQuestion = {
            thing: 'ドーナツ',
            story: question.form === 'thinking' ? question.story : 'おはなし',
            reason: skill.teaching.reason,
            question,
          }
          const entry = { k: skill.id, c: course.id, r: 0, v: written }
          const kept = { ...entry, v: { ...written, question: forPaper(question) } }
          expect(read(entry), `${skill.id} 種${seed}`).toEqual([JSON.parse(JSON.stringify(kept))])
        }
  })

  test('紙に使わない矢印の印と段の並びは、外して読む', () => {
    const marked = { ...line, marked: [{ type: 'anchor', from: 'a', parts: ['あ'] }] }
    const question = { ...thinking, good: [marked], pon: [marked], arrange: [[0]], chained: true }
    expect(read({ k: 'mul', c: '3', v: { ...v, question } })).toStrictEqual([{ k: 'mul', c: '3', v }])
  })

  test('前の版の q は、v があっても無くてもそのまま残る', () => {
    const entry = { k: 'mul', c: '3', r: 1, q, v }
    expect(read(entry)).toEqual([entry])
    expect(read({ ...entry, v: 5 })).toEqual([{ k: 'mul', c: '3', r: 1, q }])
  })

  const broken: [string, unknown][] = [
    ['null', null],
    ['数', 3],
    ['空', {}],
    ['thing', { ...v, thing: 1 }],
    ['reason', { ...v, reason: undefined }],
    ['story', { ...v, story: [{ type: 'なぞ' }] }],
    ['story の名前', { ...v, story: [{ type: 'toString' }] }],
    ['question', { ...v, question: undefined }],
    ...(
      [
        ['form', { form: 'なぞ' }],
        ['layout', { layout: 'なぞ' }],
        ['good', { good: {} }],
        ['good の行', { good: [{ text: 'あ' }] }],
        ['pon', { pon: [null] }],
        ['行の数', { pon: [line, line] }],
        ['wrongAt', { wrongAt: 1 }],
        ['wrongAt の型', { wrongAt: '0' }],
        ['choices', { choices: [1] }],
        ['oops', { oops: null }],
        ['figure', { figure: { type: 'なぞ' } }],
        ['figure の数', { figure: { type: 'queue', people: -1 } }],
        ['listening', { listening: { english: 'a' } }],
        ['色', { good: [{ text: [{ type: 'swatch', color: 'なぞ' }], voice: 'あ' }] }],
      ] as const
    ).map(([name, patch]): [string, unknown] => [name, { ...v, question: { ...thinking, ...patch } }]),
    ...(
      [
        ['operator', { operator: '÷' }],
        ['けた', { a: 10_000 }],
        ['digit', { good: [{ digit: 10, voice: 'あ', carry: 0 }] }],
        ['pon の digit', { pon: [{ voice: 'あ', carry: 0 }] }],
        ['答えの欄', { good: Array.from({ length: 6 }, () => column.good[0]) }],
      ] as const
    ).map(([name, patch]): [string, unknown] => [name, { ...v, question: { ...column, ...patch } }]),
  ]

  test('筆算の v も読める', () => {
    const entry = { k: 'mul', c: '3', r: 0, v: { ...v, question: column } }
    expect(read(entry)).toEqual([entry])
  })

  test.each(broken)('こわれた v（%s）は、v だけ捨てて数は残す', (_, value) => {
    expect(read({ k: 'mul', c: '3', r: 1, v: value })).toStrictEqual([{ k: 'mul', c: '3', r: 1 }])
  })

  test('v を持つ記録は、そのまま書き戻す', () => {
    const data = parseSaveData(JSON.stringify({ log: { d: '2026-12-28', q: [{ k: 'mul', c: '3', v }] } }), SKILLS)
    expect(JSON.parse(serializeSaveData(data))).toMatchObject({ log: { q: [{ v }] } })
    // 前の版に戻しても、v を持ったまま読める
    expect(JSON.parse(oldRest(serializeSaveData(data)))).toMatchObject({ log: { q: [{ v }] } })
  })
})

test('過ぎた日の記録も、書いて読み戻せる。こわれた日だけ捨てる', () => {
  const day = (d: string) => ({ d, t: 1, ms: 2, q: [{ k: 'mul', c: '3', r: 0 }] })
  const read = (past: unknown) => parseSaveData(JSON.stringify({ log: day('2026-12-28'), past }), SKILLS)
  const data = read([day('2026-12-27'), null, { d: 5 }, day('2026-12-25')])
  expect(data.past?.map(({ date }) => date)).toEqual(['2026-12-27', '2026-12-25'])
  const written = serializeSaveData(data)
  expect(parseSaveData(written, SKILLS)).toEqual(data)
  // 前の版は、きょうの記録だけを読む
  expect(JSON.parse(oldRest(written))).toMatchObject({ log: { d: '2026-12-28' } })
  for (const past of [undefined, null, 5, 'x', {}, []]) expect(read(past)).not.toHaveProperty('past')
})

describe('localStorage の読み書き', () => {
  afterEach(() => vi.unstubAllGlobals())

  test("名前 'pon' に書いて、読み戻せる", () => {
    const stored = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    })
    const data: SaveData = { ...newSaveData(), subject: 'kokugo' }
    storeSaveData(data)
    expect([...stored.keys()]).toEqual(['pon'])
    expect(loadSaveData(SKILLS)).toEqual(data)
  })

  test('使えない端末でも止まらない', () => {
    const fail = () => {
      throw new Error('使えない')
    }
    vi.stubGlobal('localStorage', { getItem: fail, setItem: fail })
    expect(() => storeSaveData(newSaveData())).not.toThrow()
    expect(loadSaveData(SKILLS)).toEqual(newSaveData())
  })
})
