import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { differs, Game, sameText, type Page, type Stage } from '../game/game'
import { newSaveData } from '../game/save'
import { isDay, PHASES, type Play } from './plays'
import { day } from './samples'
import { watchGame } from './watch'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms)

function setUp() {
  const stage: Stage = {
    speak: async () => {},
    hush: () => {},
    sound: () => {},
    music: () => {},
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    now: () => new Date(),
    calm: () => false,
    store: () => {},
  }
  const game = new Game(newSaveData(), stage)
  const told: { play: Play; again: boolean }[] = []
  const watcher = watchGame(
    game,
    () => Date.now(),
    (play, again) => told.push({ play, again }),
  )
  const page = () => {
    const { page: current } = game.getState()
    if (!current) throw new Error('ページが無い')
    return current
  }
  const until = async (phase: Page['phase']) => {
    for (let i = 0; i < 400 && page().phase !== phase; i++) await pass(100)
    expect(page().phase).toBe(phase)
  }
  const wrongLine = () => page().question.pon.findIndex((_, index) => differs(page().question, index))
  const rightChoice = () => {
    const { question, found, choices } = page()
    const at = found ?? 0
    const answer = question.form === 'column' ? String(question.good[at]?.digit) : question.good[at]?.text
    return choices.findIndex((choice) => sameText(choice, answer))
  }
  return { game, watcher, told, page, until, wrongLine, rightChoice }
}

test('まよいながら1問教えると、まちがえた回数、使ったボタン、場面ごとの秒数が残る', async () => {
  const { game, told, page, until, wrongLine, rightChoice } = setUp()
  game.open('1')
  await until('asking')
  game.hold()
  await pass(7000)
  const line = wrongLine()
  const fine = page().question.pon.findIndex((_, index) => index !== line)
  game.circle(fine)
  game.circle(fine)
  await pass(3000)
  game.circle(line)
  const right = rightChoice()
  const [first = 0] = page()
    .choices.keys()
    .filter((choice) => choice !== right)
  game.choose(first)
  await pass(5000)
  game.choose(right)
  for (const [number, { reply }] of page().reasons.entries()) if (reply !== null) void game.teach(number)
  const jokes = page().triedReasons.length
  void game.teach(page().reasons.findIndex(({ reply }) => reply === null))
  await until('praise')
  void game.flower()
  await pass(100)
  expect(told, '終わるまでは渡さない').toEqual([])
  const { skill } = page()
  void game.next()

  expect(told).toHaveLength(1)
  const { play, again } = told[0]!
  expect(again).toBe(false)
  expect(play).toMatchObject({
    course: '1',
    skill: skill.id,
    misses: { circle: 2, answer: 1, reason: jokes },
    used: { hold: true, fast: false, reread: false },
    byChild: true,
    end: 'ready',
  })
  expect(jokes).toBeGreaterThan(0)
  expect(play.seconds).toMatchObject({ waiting: 10, choosing: 5 })
  expect(isDay({ ...day, plays: [play] })).toBe(true)
})

test('考えている途中でやめた所が分かる', async () => {
  const { game, told, until } = setUp()
  game.open('1')
  await until('asking')
  game.hold()
  await pass(4000)
  void game.goodbye()
  await pass(3000)
  game.close()
  expect(told.map(({ play }) => play)).toMatchObject([{ end: 'waiting', byChild: false, seconds: { waiting: 4 } }])
})

test('見ているだけの子。ポンが自分から読み直しても、ボタンを使ったことにはしない', async () => {
  const { game, told, until } = setUp()
  game.open('1')
  await until('lost')
  await pass(20_000)
  game.close()
  expect(told[0]?.play).toMatchObject({ end: 'lost', byChild: false, used: { hold: false, reread: false } })
})

test('「はやく」と「ゆっくり読む」を使った', async () => {
  const { game, told, until } = setUp()
  game.open('1')
  await until('writing')
  game.hurry()
  await until('asking')
  void game.reread()
  await pass(30_000)
  game.close()
  expect(told[0]?.play.used).toEqual({ hold: true, fast: true, reread: true })
})

test('画面が隠れたら途中の記録を渡し、隠れていた間は数えない。続きは同じ問題として渡す', async () => {
  const { game, watcher, told, until } = setUp()
  watcher.hide()
  expect(told, '遊んでいない時は何も渡さない').toEqual([])
  game.open('1')
  await until('asking')
  game.hold()
  await pass(2000)
  watcher.hide()
  await pass(3_600_000)
  watcher.show()
  await pass(1000)
  game.close()
  expect(told.map(({ again }) => again)).toEqual([false, true])
  expect(told.map(({ play }) => play.seconds.waiting)).toEqual([2, 3])

  game.open('1')
  await until('writing')
  game.close()
  expect(told.at(-1)?.again, '次の問題は、別の記録').toBe(false)
})

test('置いたままの時間には上限がある', async () => {
  const { game, told, until } = setUp()
  game.open('1')
  await until('asking')
  game.hold()
  await pass(3_600_000)
  game.close()
  expect(told[0]?.play.seconds.waiting).toBe(600)
})

test('遊びの場面の名前が、記録の場面の名前と同じ', () => {
  // 片方だけに足すと、型が合わずに落ちる
  const all: readonly Page['phase'][] = PHASES
  const back: (phase: Page['phase']) => (typeof PHASES)[number] = (phase) => phase
  expect(all.map(back)).toHaveLength(new Set(PHASES).size)
})

test('待たせている間に読み直しても、囲みまちがいには数えない', async () => {
  const { game, told, until } = setUp()
  game.open('1')
  await until('asking')
  game.hold()
  await pass(1000)
  void game.reread()
  await pass(20_000)
  game.close()
  expect(told[0]?.play).toMatchObject({ misses: { circle: 0 }, used: { reread: true } })
})

test('書き直しの場面で「はやく」が切れても、使ったことは残る', async () => {
  const { game, told, page, until, wrongLine, rightChoice } = setUp()
  game.open('1')
  await until('writing')
  game.hurry()
  await until('asking')
  game.hold()
  game.circle(wrongLine())
  game.choose(rightChoice())
  void game.teach(page().reasons.findIndex(({ reply }) => reply === null))
  await until('praise')
  expect(page().fast).toBe(false)
  game.close()
  expect(told[0]?.play.used.fast).toBe(true)
})
