// 声。端末の声で読み、声が無い端末では鳴き声にする
import { isLive, onQuiet, playChirps } from './audio'
import { toSpeech } from './reading'

type VoiceInfo = Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'localService'>
type Part<V> = { text: string; voice: V; lang: string; pitch: number; rate: number }

const tag = (voice: VoiceInfo) => voice.lang.replace('_', '-')

/** かざりの声（Mac の Albert など）を引かないように、きれいな声から順に選ぶ */
function englishVoice<V extends VoiceInfo>(voices: readonly V[]): V | undefined {
  const score = (v: V) =>
    Number(/Samantha|Google US|Ava|Allison|Natural/.test(v.name)) * 4 +
    Number(tag(v) === 'en-US') * 2 +
    Number(v.localService)
  return voices.filter((v) => /^en\b/.test(tag(v))).toSorted((a, b) => score(b) - score(a))[0]
}

/** ‹ › の中は英語の声、ほかは日本語の声。声が無い所は飛ばす */
export function planSpeech<V extends VoiceInfo>(text: string, voices: readonly V[], slow: boolean): Part<V>[] {
  const japanese = voices.find((v) => tag(v).startsWith('ja'))
  const english = englishVoice(voices)
  return text.split(/[‹›]/).flatMap((piece, i) => {
    const isEnglish = i % 2 === 1
    const voice = isEnglish ? english : japanese
    const spoken = isEnglish ? piece : toSpeech(piece)
    if (!voice || !/[ぁ-んァ-ヶ一-龥A-Za-z]/.test(spoken)) return []
    return [
      {
        text: spoken,
        voice,
        lang: isEnglish ? tag(voice) : 'ja-JP',
        pitch: isEnglish ? 1 : slow ? 1.3 : 1.6,
        rate: isEnglish ? (slow ? 0.6 : 0.85) : slow ? 0.8 : 1.1,
      },
    ]
  })
}

function deviceVoices(): SpeechSynthesisVoice[] {
  try {
    return speechSynthesis.getVoices()
  } catch {
    return []
  }
}

// 声は1つだけ。今話している物を終わらせる関数を持つ
let stopCurrent: (() => void) | undefined

export function hush(): void {
  stopCurrent?.()
  try {
    speechSynthesis.cancel()
  } catch {
    // 声の無い端末
  }
}
onQuiet(hush)

export function speak(text: string, options: { slow?: boolean } = {}): Promise<void> {
  hush()
  if (!isLive()) return Promise.resolve()
  const slow = options.slow ?? false
  return new Promise((resolve) => {
    const timers: ReturnType<typeof setTimeout>[] = []
    let stopChirps: (() => void) | undefined
    let done = false
    // 読み上げ中の物を持っておかないと、途中で片づけられて終わりの知らせが来ないことがある
    let utterances: SpeechSynthesisUtterance[] = []
    const finish = () => {
      done = true
      timers.forEach(clearTimeout)
      utterances = []
      resolve()
    }
    const stop = () => {
      stopChirps?.()
      finish()
    }
    stopCurrent = stop
    timers.push(setTimeout(finish, text.length * (slow ? 400 : 210) + 1500))

    const chirp = () => {
      if (stopChirps) return
      const letters = [...text.replace(/[^ぁ-んァ-ヶ0-9]/g, '')].slice(0, 26)
      stopChirps = playChirps(letters.map((c) => 520 + (c.charCodeAt(0) % 9) * 45))
      // 上限の時間と鳴き声の終わりの、早く来たほうで終わる
      timers.push(setTimeout(finish, letters.length * 75 + 100))
    }
    const parts = planSpeech(text, deviceVoices(), slow)
    if (!parts.length) return chirp()

    // cancel の直後に speak すると、Android で前の声と混ざったり消えたりするので少し空ける
    timers.push(
      setTimeout(() => {
        try {
          utterances = parts.map((part, i) => {
            const u = new SpeechSynthesisUtterance(part.text)
            u.voice = part.voice
            u.lang = part.lang
            u.pitch = part.pitch
            u.rate = part.rate
            if (i === parts.length - 1) u.onend = finish
            u.onerror = (event) => {
              if (stopCurrent === stop && !done && event.error === 'not-allowed') chirp()
              else finish()
            }
            return u
          })
          utterances.forEach((u) => speechSynthesis.speak(u))
        } catch {
          chirp()
        }
      }, 60),
    )
  })
}

export const hasEnglishVoice = (): boolean => englishVoice(deviceVoices()) !== undefined

/** 声の一覧は開いた少し後に届く。届くか、ms たつまで待つ */
export function waitForVoices(ms: number): Promise<void> {
  if (deviceVoices().length) return Promise.resolve()
  return new Promise((resolve) => {
    try {
      const done = () => {
        clearTimeout(timer)
        speechSynthesis.removeEventListener('voiceschanged', done)
        resolve()
      }
      const timer = setTimeout(done, ms)
      speechSynthesis.addEventListener('voiceschanged', done)
    } catch {
      resolve()
    }
  })
}
