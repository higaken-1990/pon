// テストで使う偽の AudioContext と speechSynthesis。鳴らした物を log に残す
export type Sound = {
  kind: 'tone' | 'noise'
  type: string
  hz: number
  to: number
  at: number
  len: number
  volume: number
  offset: number
}

const round = (n: number) => Math.round(n * 10000) / 10000

export function createFakeAudio(initial: 'running' | 'suspended' = 'suspended') {
  const log: Sound[] = []
  const disconnected: unknown[] = []
  class Param {
    values: [number, number][] = []
    setValueAtTime(v: number, t: number) {
      this.values.push([v, t])
    }
    exponentialRampToValueAtTime(v: number, t: number) {
      this.values.push([v, t])
    }
  }
  class Node {
    type = ''
    buffer: unknown = null
    gain = new Param()
    frequency = new Param()
    next: Node | undefined
    connect(to: Node) {
      this.next = to
      return to
    }
    disconnect() {
      disconnected.push(this)
    }
    start(at: number, offset = 0) {
      const isNoise = this.buffer !== null
      const filter = isNoise ? this.next! : this
      const gain = filter.next!.gain.values
      const [first, second] = filter.frequency.values
      log.push({
        kind: isNoise ? 'noise' : 'tone',
        type: filter.type,
        hz: round(first![0]),
        to: round(second?.[0] ?? 0),
        at: round(at),
        len: round(gain[2]![1] - gain[0]![1]),
        volume: gain[1]![0],
        offset: round(offset),
      })
    }
    stop() {}
  }
  class FakeAudioContext {
    state: string = initial
    currentTime = 0
    sampleRate = 8
    destination = new Node()
    onstatechange: (() => void) | null = null
    createDynamicsCompressor = () => new Node()
    createGain = () => new Node()
    createOscillator = () => new Node()
    createBiquadFilter = () => new Node()
    createBufferSource = () => new Node()
    createBuffer = (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) })
    async resume() {
      this.state = 'running'
      this.onstatechange?.()
    }
    async suspend() {
      this.state = 'suspended'
      this.onstatechange?.()
    }
  }
  return { log, disconnected, FakeAudioContext }
}

export const voice = (name: string, lang: string, localService = true) =>
  ({ name, lang, localService, default: false, voiceURI: name }) as SpeechSynthesisVoice

export type Spoken = {
  text: string
  voice: SpeechSynthesisVoice | null
  lang: string
  pitch: number
  rate: number
  onend: (() => void) | null
  onerror: ((event: { error: string }) => void) | null
}

export function createFakeSpeech(voices: SpeechSynthesisVoice[]) {
  const spoken: Spoken[] = []
  const listeners = new Set<() => void>()
  class Utterance {
    voice = null
    lang = ''
    pitch = 1
    rate = 1
    onend = null
    onerror = null
    text: string
    constructor(text: string) {
      this.text = text
    }
  }
  const synthesis = {
    cancels: 0,
    getVoices: () => voices,
    speak: (u: Spoken) => void spoken.push(u),
    cancel() {
      this.cancels++
    },
    addEventListener: (_: string, listener: () => void) => void listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => void listeners.delete(listener),
  }
  const arrive = (...added: SpeechSynthesisVoice[]) => {
    voices.push(...added)
    listeners.forEach((listener) => listener())
  }
  return { spoken, synthesis, Utterance, arrive, listeners }
}
