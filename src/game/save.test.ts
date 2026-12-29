import { afterEach, describe, expect, test, vi } from 'vitest'
import { between, oldGame } from '../../test/old'
import { seeded } from '../../test/seeded'
import { int, pick, take } from '../lessons/random'
import type { CourseId } from '../lessons/types'
import { FORM_IDS, newProgress } from './growth'
import {
  loadSaveData,
  newSaveData,
  parseSaveData,
  serializeSaveData,
  storeSaveData,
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

/** 前の版は、記録が無い時は ko を持たない。新しい版は 0 を書く */
function asOldSaves(text: string | null) {
  const { log, ko = 0, ...courses } = openWithOld(text)
  return JSON.stringify({ ...courses, ko, log })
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

describe('前の版と同じに読める', () => {
  test('種つきの乱数で作った 3000通り', () => {
    const shapes = { current: 0, older: 0, logged: 0, broken: 0 }
    for (let seed = 0; seed < 3000; seed++) {
      const text = seeded(seed, randomRecord)
      const data = parseSaveData(text, SKILLS)
      const written = serializeSaveData(data)
      expect(written, `種${seed}: ${text}`).toBe(asOldSaves(text))
      // 書いたものを前の版が読んでも、もう一度読んでも変わらない
      expect(asOldSaves(written), `種${seed}`).toBe(written)
      expect(parseSaveData(written, SKILLS)).toEqual(data)
      if (data.courses['1'].helped > 0) shapes.current++
      if (text?.startsWith('{"known"')) shapes.older++
      if (data.log?.entries.length) shapes.logged++
      if (written === serializeSaveData(newSaveData())) shapes.broken++
    }
    for (const found of Object.values(shapes)) expect(found).toBeGreaterThan(100)
  })

  test('図鑑が無かった版の記録は、助けた数に近い姿で引き継ぐ', () => {
    for (const [saved, form] of [
      [0, 'chibi'],
      [1, 'chibi'],
      [2, 'megane'],
      [7, 'megane'],
      [8, 'tencho'],
      [14, 'tencho'],
      [15, 'osama'],
      [44, 'osama'],
      [45, 'uchu'],
    ] as const) {
      const course = parseSaveData(JSON.stringify({ known: ['mul', 'なぞ'], saved }), SKILLS).courses['3']
      expect(course).toMatchObject({ form, helped: saved, growth: saved, known: ['mul'] })
      expect(course.met[0]).toBe('chibi')
      expect(course.met).toContain(form)
    }
  })

  test('saved が無い記録は、教え終わった数を助けた数にする', () => {
    const data = parseSaveData(JSON.stringify({ known: ['mul', 'clock'] }), SKILLS)
    expect(data.courses['3'].helped).toBe(2)
    expect(data.courses['1']).toEqual(newProgress())
  })

  test('こわれた記録でも始められる', () => {
    for (const course of [null, 5, 'x', { got: 5, form: 'なぞ', n: -3 }, { got: ['なぞ'], known: 7 }]) {
      const data = parseSaveData(JSON.stringify({ 1: course }), SKILLS)
      expect(data.courses['1']).toMatchObject({ form: 'chibi', growth: 0, met: ['chibi'] })
    }
    for (const text of [null, '', '{', 'null', '0'])
      expect(parseSaveData(text, SKILLS)).toEqual({ courses: newSaveData().courses, subject: 'sansu' })
  })

  test('姿の名前ではない form は使わない', () => {
    // 前の版は toString などを姿と取り違える。新しい版ではちびポンにする
    const data = parseSaveData(JSON.stringify({ 1: { got: ['chibi'], form: 'toString' } }), SKILLS)
    expect(data.courses['1'].form).toBe('chibi')
  })

  test('今の版の記録を、そのままの文字列で書き戻す', () => {
    const course = { known: ['tasu'], saved: 9, n: 4, f: 1, p: 2, form: 'hoppe', got: ['chibi', 'hoppe'] }
    const fresh = { known: [], saved: 0, n: 0, f: 0, p: 0, form: 'chibi', got: ['chibi'] }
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
