import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { between } from '../../test/old'
import { seeded } from '../lessons/random'
import { createFakeAudio } from './fakes'

let fake: ReturnType<typeof createFakeAudio>
let audio: typeof import('./audio')

beforeEach(async () => {
  vi.useFakeTimers()
  vi.resetModules()
  fake = createFakeAudio()
  vi.stubGlobal('AudioContext', fake.FakeAudioContext)
  audio = await import('./audio')
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

type Old = {
  SE: Record<string, () => void>
  tune: (notes: number[], gap?: number, type?: string) => void
  fanfare: () => void
  tone: (...args: unknown[]) => void
  LADDER: number[]
  scene: (phase: string, level: number) => void
}

/** 前の版の音の部分を、偽の AudioContext で動かす */
function loadOld() {
  const old = createFakeAudio('running')
  const ac = new old.FakeAudioContext()
  const code = between('// 音はその場で合成する。', 'function pose')
  const api = new Function(
    'ac',
    `let voice=true,bus=ac.createGain(),hiss={},phase='',tense=[],run=1;const document={hidden:false}
     const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1))
     //${code}
     return{SE,tune,fanfare,tone,LADDER,scene:(p,level)=>{phase=p;tense=[1,level]}}`,
  )(ac) as Old
  return { log: old.log, api }
}

const SAME: [string, (old: Old) => void, () => void][] = [
  ...(['pencil', 'trip', 'boing', 'swipe', 'stamp', 'oops', 'rain'] as const).map(
    (name): [string, (old: Old) => void, () => void] => [name, (o) => o.SE[name]!(), () => audio.effects[name]()],
  ),
  ['fanfare', (o) => o.fanfare(), () => audio.effects.fanfare()],
  ['rewind', (o) => o.tune([900, 760, 640, 520, 420], 0.06, 'square'), () => audio.effects.rewind()],
  ['found', (o) => o.tune([880, 660]), () => audio.effects.found()],
  ['right', (o) => o.tune([660, 880]), () => audio.effects.right()],
  ['wrong', (o) => o.tone(200, 0, 'triangle', 0.3), () => audio.effects.wrong()],
  ['nope', (o) => o.tone(240), () => audio.effects.nope()],
  ['joke', (o) => o.tone(260), () => audio.effects.joke()],
  ['understood', (o) => o.tune([523, 659, 784]), () => audio.effects.understood()],
  ...[0, 1, 3, 6, 9].map((count): [string, (old: Old) => void, () => void] => [
    `combo ${count}`,
    (o) => {
      const l = o.LADDER[Math.min(Math.max(count, 1), 6) - 1]!
      o.tone(l, 0)
      o.tone(l * 1.5, 0.11)
    },
    () => audio.effects.combo(count),
  ]),
  ['morph', (o) => o.tone(330 * 1.12 ** 5, 0, 'square', 0.14, 0.08), () => audio.effects.morph(5)],
]

describe('効果音', () => {
  test.each(SAME)('%s は前の版と同じ音', async (_, before, after) => {
    await audio.wakeAudio()
    const old = loadOld()
    seeded(1, () => before(old.api))
    seeded(1, after)
    expect(old.log.length).toBeGreaterThan(0)
    expect(fake.log).toEqual(old.log)
  })

  test('赤ペンの丸は 3000Hz 前後の小さめの雑音', async () => {
    await audio.wakeAudio()
    audio.effects.penCircle()
    expect(fake.log).toHaveLength(1)
    expect(fake.log[0]).toMatchObject({ kind: 'noise', len: 0.35 })
    expect(fake.log[0]!.hz).toBeGreaterThan(2500)
    expect(fake.log[0]!.volume).toBeLessThan(0.35)
  })
})

describe('鳴らす・切る', () => {
  test('触るまでは waiting で、何も鳴らない。起こすと on', async () => {
    const change = vi.fn()
    audio.onSoundChange(change)
    expect(audio.soundState()).toBe('waiting')
    audio.effects.boing()
    await audio.wakeAudio()
    expect(fake.log).toEqual([])
    expect(audio.soundState()).toBe('on')
    expect(change).toHaveBeenCalled()
  })

  test('切ると効果音も音楽も鳴らず、戻すと鳴る', async () => {
    await audio.wakeAudio()
    audio.setSoundOn(false)
    expect(audio.soundState()).toBe('off')
    audio.effects.boing()
    audio.effects.pencil()
    audio.music.set('writing')
    vi.advanceTimersByTime(2000)
    expect(fake.log).toEqual([])
    audio.setSoundOn(true)
    audio.effects.boing()
    expect(fake.log).not.toEqual([])
  })

  test('聞くのをやめたら知らせない', () => {
    const change = vi.fn()
    audio.onSoundChange(change)()
    audio.setSoundOn(false)
    expect(change).not.toHaveBeenCalled()
  })

  test('resume が返らなくても 400ms で待つのをやめる', async () => {
    fake.FakeAudioContext.prototype.resume = () => new Promise<void>(() => {})
    const done = vi.fn()
    void audio.wakeAudio().then(done)
    await vi.advanceTimersByTimeAsync(399)
    expect(done).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(done).toHaveBeenCalled()
  })

  test('AudioContext の無い端末でも例外が出ない', async () => {
    vi.stubGlobal('AudioContext', undefined)
    await expect(audio.wakeAudio()).resolves.toBeUndefined()
    audio.setSoundOn(true)
    audio.effects.fanfare()
    audio.watchVisibility()()
    expect(audio.soundState()).toBe('waiting')
  })

  test('画面が隠れたら止めて声も止め、戻ったら動かす', async () => {
    let change = () => {}
    const page = {
      hidden: false,
      addEventListener: (_: string, listener: () => void) => void (change = listener),
      removeEventListener: () => void (change = () => {}),
    }
    vi.stubGlobal('document', page)
    const quiet = vi.fn()
    audio.onQuiet(quiet)
    await audio.wakeAudio()
    const stop = audio.watchVisibility()
    page.hidden = true
    change()
    expect(audio.soundState()).toBe('waiting')
    expect(quiet).toHaveBeenCalledTimes(1)
    page.hidden = false
    change()
    expect(audio.soundState()).toBe('on')
    stop()
    page.hidden = true
    change()
    expect(audio.soundState()).toBe('on')
  })
})

describe('音楽', () => {
  const listen = (scene: Parameters<typeof audio.music.set>[0], level?: 0 | 1 | 2) => {
    fake.log.length = 0
    audio.music.set(scene, level)
    vi.advanceTimersByTime(180 * 96)
    return [...fake.log]
  }

  test.each([
    ['writing', 'write', 0],
    ['done', 'done', 0],
    ['asking', 'ask', 0],
    ['asking', 'ask', 1],
    ['asking', 'ask', 2],
    ['goodbye', 'end', 0],
  ] as const)('%s（%s %i）は前の版と同じ', async (scene, phase, level) => {
    await audio.wakeAudio()
    const old = loadOld()
    old.api.scene(phase, level)
    vi.advanceTimersByTime(180 * 96)
    const before = [...old.log]
    old.api.scene('', 0)
    const after = listen(scene, level)
    // 前の版も新しい版も、同じ拍の位置から数える
    expect(before.length).toBeGreaterThan(0)
    expect(after).toEqual(before)
  })

  test('tension が上がると速くなり、none で止まる', async () => {
    await audio.wakeAudio()
    const counts = ([0, 1, 2] as const).map((level) => listen('asking', level).length)
    expect(counts).toEqual([24, 32, 48])
    expect(listen('none')).toEqual([])
  })

  test('タブが隠れている間は鳴らさない', async () => {
    await audio.wakeAudio()
    vi.stubGlobal('document', { hidden: true })
    expect(listen('writing')).toEqual([])
  })
})
