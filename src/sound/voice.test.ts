import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createFakeAudio, createFakeSpeech, voice } from './fakes'

const albert = voice('Albert', 'en-US')
const samantha = voice('Samantha', 'en-US')
const kyoko = voice('Kyoko', 'ja_JP')

let fake: ReturnType<typeof createFakeAudio>
let speech: ReturnType<typeof createFakeSpeech>
let audio: typeof import('./audio')
let mod: typeof import('./voice')

async function setup(voices = [albert, samantha, kyoko]) {
  speech = createFakeSpeech([...voices])
  vi.stubGlobal('speechSynthesis', speech.synthesis)
  vi.stubGlobal('SpeechSynthesisUtterance', speech.Utterance)
  await audio.wakeAudio()
}
beforeEach(async () => {
  vi.useFakeTimers()
  vi.resetModules()
  fake = createFakeAudio()
  vi.stubGlobal('AudioContext', fake.FakeAudioContext)
  audio = await import('./audio')
  mod = await import('./voice')
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** 終わったかどうかを後から見る */
const watch = (promise: Promise<void>) => {
  const state = { done: false }
  void promise.then(() => (state.done = true))
  return state
}

describe('読み分け', () => {
  const voices = [albert, samantha, kyoko]

  test('‹ › の中は英語の声、ほかは日本語の声', () => {
    expect(mod.planSpeech('8こは ‹apple›！', voices, false)).toEqual([
      { text: 'ハッコは ', voice: kyoko, lang: 'ja-JP', pitch: 1.6, rate: 1.1 },
      { text: 'apple', voice: samantha, lang: 'en-US', pitch: 1, rate: 0.85 },
    ])
  })

  test('ゆっくりの速さと高さ', () => {
    expect(mod.planSpeech('これは‹cat›', voices, true).map((p) => [p.pitch, p.rate])).toEqual([
      [1.3, 0.8],
      [1, 0.6],
    ])
  })

  test('声の無い所は飛ばす', () => {
    expect(mod.planSpeech('これは‹cat›', [kyoko], false).map((p) => p.text)).toEqual(['これは'])
    expect(mod.planSpeech('これは‹cat›', [samantha], false).map((p) => p.text)).toEqual(['cat'])
  })

  test.each([
    [[albert, samantha], 'Samantha'],
    [[albert, voice('Google US English', 'en_US', false)], 'Google US English'],
    [[voice('Daniel', 'en-GB'), albert], 'Albert'],
    [[voice('Remote', 'en-US', false), voice('Local', 'en-US')], 'Local'],
  ])('英語はきれいな声から選ぶ %#', (list, name) => {
    expect(mod.planSpeech('‹a›', list, false)[0]?.voice.name).toBe(name)
  })
})

describe('話す', () => {
  test('60ms 空けてから順に話し、最後が言い終わると終わる', async () => {
    await setup()
    const state = watch(mod.speak('これは‹cat›'))
    expect(speech.spoken).toEqual([])
    await vi.advanceTimersByTimeAsync(60)
    expect(speech.spoken.map((u) => [u.text, u.voice?.name, u.lang, u.pitch, u.rate])).toEqual([
      ['これは', 'Kyoko', 'ja-JP', 1.6, 1.1],
      ['cat', 'Samantha', 'en-US', 1, 0.85],
    ])
    expect(speech.spoken[0]!.onend).toBeNull()
    speech.spoken[1]!.onend!()
    await vi.advanceTimersByTimeAsync(0)
    expect(state.done).toBe(true)
  })

  test('知らせが来なくても上限の時間で終わる', async () => {
    await setup()
    const state = watch(mod.speak('あいう', { slow: true }))
    await vi.advanceTimersByTimeAsync(2699)
    expect(state.done).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(state.done).toBe(true)
  })

  test('hush と次の speak で、前の Promise がすぐ終わる', async () => {
    await setup()
    const first = watch(mod.speak('ひとつめ'))
    const second = watch(mod.speak('ふたつめ'))
    await vi.advanceTimersByTimeAsync(0)
    expect([first.done, second.done]).toEqual([true, false])
    mod.hush()
    await vi.advanceTimersByTimeAsync(60)
    expect(second.done).toBe(true)
    expect(speech.spoken).toEqual([])
    expect(speech.synthesis.cancels).toBeGreaterThan(0)
  })

  test('声の無い端末では鳴き声になり、終わる', async () => {
    await setup([])
    const state = watch(mod.speak('ポン12'))
    expect(fake.log.map((s) => [s.type, s.hz, s.at, s.len, s.volume])).toEqual(
      [...'ポン12'].map((c, i) => ['square', 520 + (c.charCodeAt(0) % 9) * 45, Math.round(i * 75) / 1000, 0.06, 0.03]),
    )
    await vi.advanceTimersByTimeAsync(399)
    expect(state.done).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(state.done).toBe(true)
  })

  test('鳴き声は hush で切れる', async () => {
    await setup([])
    const state = watch(mod.speak('ポン'))
    mod.hush()
    await vi.advanceTimersByTimeAsync(0)
    expect(state.done).toBe(true)
    expect(fake.disconnected).toHaveLength(1)
  })

  test('speechSynthesis の無い端末でも鳴き声になる', async () => {
    await audio.wakeAudio()
    const state = watch(mod.speak('ポン'))
    expect(fake.log).toHaveLength(2)
    expect(() => mod.hush()).not.toThrow()
    expect(mod.hasEnglishVoice()).toBe(false)
    await vi.advanceTimersByTimeAsync(0)
    expect(state.done).toBe(true)
    await expect(mod.waitForVoices(10)).resolves.toBeUndefined()
  })

  test('読み上げを断られたら、鳴き声は1回だけ', async () => {
    await setup()
    const state = watch(mod.speak('ポ‹a›'))
    await vi.advanceTimersByTimeAsync(60)
    speech.spoken.forEach((u) => u.onerror!({ error: 'not-allowed' }))
    expect(fake.log).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(175)
    expect(state.done).toBe(true)
  })

  test('音を切っている時は何も鳴らず、すぐ終わる', async () => {
    await setup()
    audio.setSoundOn(false)
    const state = watch(mod.speak('ポン'))
    await vi.advanceTimersByTimeAsync(60)
    expect(state.done).toBe(true)
    expect(speech.spoken).toEqual([])
    expect(fake.log).toEqual([])
  })

  test('話している途中で音を切ると、声が止まる', async () => {
    await setup()
    const state = watch(mod.speak('ながい はなし'))
    const cancels = speech.synthesis.cancels
    audio.setSoundOn(false)
    await vi.advanceTimersByTimeAsync(60)
    expect(state.done).toBe(true)
    expect(speech.synthesis.cancels).toBeGreaterThan(cancels)
    expect(speech.spoken).toEqual([])
  })
})

describe('声の一覧', () => {
  test('届くまで待ち、届いたら聞くのをやめる', async () => {
    await setup([])
    expect(mod.hasEnglishVoice()).toBe(false)
    const state = watch(mod.waitForVoices(1000))
    await vi.advanceTimersByTimeAsync(10)
    expect(state.done).toBe(false)
    speech.arrive(samantha)
    await vi.advanceTimersByTimeAsync(0)
    expect(state.done).toBe(true)
    expect(speech.listeners.size).toBe(0)
    expect(mod.hasEnglishVoice()).toBe(true)
  })

  test('届かなければ時間で終わる', async () => {
    await setup([])
    const state = watch(mod.waitForVoices(1000))
    await vi.advanceTimersByTimeAsync(1000)
    expect(state.done).toBe(true)
  })
})
