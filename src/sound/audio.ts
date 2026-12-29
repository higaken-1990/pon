// 効果音と音楽。音はその場で合成する。ブラウザの物は、呼ばれるまで触らない
type Listener = () => void

let context: AudioContext | undefined
let bus: AudioNode | undefined
let hiss: AudioBuffer | undefined
let soundOn = true
const changeListeners = new Set<Listener>()
const quietListeners = new Set<Listener>()

const notify = () => changeListeners.forEach((listener) => listener())
const quiet = () => quietListeners.forEach((listener) => listener())
const isHidden = () => typeof document !== 'undefined' && document.hidden

/** 鳴らせない間に鳴らすと溜まって一度に鳴るので、running のときだけ */
export const isLive = () => soundOn && context?.state === 'running'

function createContext() {
  if (context) return context
  const created = new AudioContext()
  const compressor = created.createDynamicsCompressor()
  compressor.connect(created.destination)
  const buffer = created.createBuffer(1, created.sampleRate, created.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  created.onstatechange = notify
  bus = compressor
  hiss = buffer
  context = created
  return created
}

const resume = () => context?.resume().catch(() => {})

/** AudioContext を用意して動かす。触った時に呼ぶ */
export async function wakeAudio(): Promise<void> {
  if (isHidden()) return
  try {
    await Promise.race([createContext().resume(), new Promise((done) => setTimeout(done, 400))])
  } catch {
    // 音を作れない端末では何もしない
  }
  notify()
}

export function setSoundOn(on: boolean): void {
  soundOn = on
  if (on) void wakeAudio()
  else quiet()
  notify()
}

export const soundState = (): 'off' | 'waiting' | 'on' => (!soundOn ? 'off' : isLive() ? 'on' : 'waiting')

export function onSoundChange(listener: Listener): () => void {
  changeListeners.add(listener)
  return () => void changeListeners.delete(listener)
}

/** 鳴っている物を止める時（音を切った、画面が隠れた）に呼んでもらう */
export function onQuiet(listener: Listener): () => void {
  quietListeners.add(listener)
  return () => void quietListeners.delete(listener)
}

/** 画面が隠れたら止め、戻ったら動かす */
export function watchVisibility(): () => void {
  if (typeof document === 'undefined') return () => {}
  const change = () => {
    if (document.hidden) {
      context?.suspend().catch(() => {})
      quiet()
    } else if (soundOn) void resume()
  }
  document.addEventListener('visibilitychange', change)
  return () => document.removeEventListener('visibilitychange', change)
}

/** 鳴らせる時だけ動かす。失敗しても外に出さない */
function play(run: (ac: AudioContext, out: AudioNode) => void) {
  if (!context || !bus || !isLive()) return
  try {
    run(context, bus)
  } catch {
    // 鳴らなくても遊びは続ける
  }
}

/** 音量の山をつけて out へつなぎ、鳴り始めの時刻を返す */
function envelope(ac: AudioContext, at: number, len: number, volume: number, source: AudioNode, out: AudioNode) {
  const t = ac.currentTime + at
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
  source.connect(gain).connect(out)
  return t
}

function tone(
  hz: number,
  at = 0,
  type: OscillatorType = 'triangle',
  len = 0.2,
  volume = 0.14,
  to = 0,
  out?: AudioNode,
) {
  play((ac, main) => {
    const oscillator = ac.createOscillator()
    const t = envelope(ac, at, len, volume, oscillator, out ?? main)
    oscillator.type = type
    oscillator.frequency.setValueAtTime(hz, t)
    if (to) oscillator.frequency.exponentialRampToValueAtTime(to, t + len)
    oscillator.start(t)
    oscillator.stop(t + len + 0.02)
  })
}

function noise(hz: number, at: number, len: number, volume: number, to = 0) {
  play((ac, main) => {
    const source = ac.createBufferSource()
    const filter = ac.createBiquadFilter()
    source.buffer = hiss ?? null
    source.connect(filter)
    const t = envelope(ac, at, len, volume, filter, main)
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(hz, t)
    if (to) filter.frequency.exponentialRampToValueAtTime(to, t + len)
    source.start(t, Math.random() * 0.4, len + 0.02)
  })
}

/** 声が無い時の鳴き声。返す関数で途中で止める */
export function playChirps(frequencies: readonly number[]): () => void {
  let chirps: GainNode | undefined
  play((ac, main) => {
    chirps = ac.createGain()
    chirps.connect(main)
    frequencies.forEach((hz, i) => tone(hz, i * 0.075, 'square', 0.06, 0.03, 0, chirps))
  })
  return () => chirps?.disconnect()
}

const tune = (notes: readonly number[], gap = 0.1, type?: OscillatorType) =>
  notes.forEach((hz, i) => tone(hz, i * gap, type))

const random = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1))

const LADDER = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093]

export const effects = {
  pencil() {
    ;[0, 0.08, 0.15].forEach((at) => noise(3200 + random(0, 900), at, 0.06, 0.35))
  },
  trip() {
    tone(190, 0, 'sine', 0.3, 0.3, 620)
    tone(620, 0.3, 'sine', 0.25, 0.25, 120)
    tone(130, 0.55, 'sine', 0.3, 0.5, 42)
    noise(260, 0.55, 0.16, 0.6)
  },
  boing() {
    tone(230, 0, 'sine', 0.16, 0.28, 640)
    tone(600, 0.15, 'sine', 0.18, 0.16, 330)
  },
  /** ページをめくる音 */
  swipe() {
    noise(400, 0, 0.28, 0.4, 3000)
  },
  stamp() {
    tone(110, 0, 'sine', 0.22, 0.5, 45)
    noise(900, 0, 0.07, 0.4)
  },
  oops() {
    ;[392, 370, 349].forEach((hz, i) => tone(hz, i * 0.2, 'sawtooth', 0.18, 0.06))
    tone(330, 0.6, 'sawtooth', 0.7, 0.07, 290)
  },
  rain() {
    for (let i = 0; i < 16; i++)
      tone(random(420, 900), 0.2 + Math.random() * 1.7, 'sine', 0.09, 0.09, random(900, 1500))
  },
  fanfare() {
    tune([523, 659, 784, 1047], 0.09, 'square')
    ;[523, 659, 784, 1047].forEach((hz) => tone(hz, 0.42, 'triangle', 0.9, 0.08))
  },
  /** 赤ペンで丸をかく音 */
  penCircle() {
    noise(2800, 0, 0.35, 0.18, 3300)
  },
  /** 「3びょう まえ」の巻きもどし */
  rewind() {
    tune([900, 760, 640, 520, 420], 0.06, 'square')
  },
  found() {
    tune([880, 660])
  },
  right() {
    tune([660, 880])
  },
  wrong() {
    tone(200, 0, 'triangle', 0.3)
  },
  nope() {
    tone(240)
  },
  joke() {
    tone(260)
  },
  understood() {
    tune([523, 659, 784])
  },
  /** 続けて正解した回数で高くなる */
  combo(count: number) {
    const hz = LADDER[Math.min(Math.max(count, 1), LADDER.length) - 1] ?? 1046.5
    tone(hz, 0)
    tone(hz * 1.5, 0.11)
  },
  /** 姿が入れかわる時の音。step は 0 から */
  morph(step: number) {
    tone(330 * 1.12 ** step, 0, 'square', 0.14, 0.08)
  },
}

type Scene = 'none' | 'writing' | 'asking' | 'done' | 'goodbye'

const MELODY = [
  523, 0, 659, 0, 784, 0, 659, 587, 523, 0, 440, 0, 523, 0, 0, 0, 587, 0, 698, 0, 880, 0, 698, 659, 587, 0, 494, 0, 392,
  0, 0, 0,
]
const LULLABY = [392, 330, 392, 0, 440, 392, 330, 0, 349, 294, 349, 0, 392, 330, 262, 0]

let scene: Scene = 'none'
let tension: 0 | 1 | 2 = 0
let beat = 0
let timer: ReturnType<typeof setInterval> | undefined

function tick() {
  const i = beat++
  if (!isLive() || isHidden()) return
  if (scene === 'asking') {
    if (i % (4 - tension) === 0) tone(beat % 2 ? 98 : 104, 0, 'sawtooth', 0.16, 0.1)
  } else if (scene === 'writing' || scene === 'done') {
    const note = MELODY[i % 32]
    const second = i % 32 > 15
    if (note) tone(note, 0, 'triangle', 0.16, 0.045)
    if (i % 4 === 0) tone(i % 8 ? 98 : second ? 147 : 131, 0, 'triangle', 0.2, 0.09)
    if (i % 4 === 2) [second ? 349 : 330, second ? 494 : 392].forEach((hz) => tone(hz, 0, 'square', 0.05, 0.012))
  } else if (scene === 'goodbye' && i % 3 === 0) {
    const note = LULLABY[(i / 3) % 16]
    if (note) tone(note, 0, 'sine', 0.9, 0.06)
  }
}

export const music = {
  /** tension は asking の時だけ使う。大きいほど速い */
  set(next: Scene, level: 0 | 1 | 2 = 0): void {
    scene = next
    tension = level
    if (next !== 'none') timer ??= setInterval(tick, 180)
  },
}
