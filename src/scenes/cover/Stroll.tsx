// 表紙を歩き回る ポン。ときどき つぶやき、つつくと 返事をする
import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Look } from '../../game/growth'
import { COVER_MURMURS, CRACKING, EGG_MURMURS, MURMURS, POKE_REPLIES } from '../../game/lines'
import { deal } from '../../lessons/random'
import { Pon } from '../../parts/Pon'
import { effects, wakeAudio } from '../../sound/audio'
import { speak } from '../../sound/voice'

const MUTTERS = [...COVER_MURMURS, ...MURMURS]
/** つぶやきを出しておく時間と、次まで だまる時間 */
const SHOW_MS = 7000
const REST_MS = 5000
const FIRST_MS = 1500

const watch = (change: () => void) => {
  document.addEventListener('visibilitychange', change)
  return () => document.removeEventListener('visibilitychange', change)
}
const isHidden = () => document.visibilityState === 'hidden'

export function Stroll({ look }: { look: Look }) {
  const egg = look === 'egg' || look === 'gold-egg'
  const hidden = useSyncExternalStore(watch, isHidden)
  const [said, setSaid] = useState<{ text: string; poked: boolean } | null>(null)

  useEffect(() => {
    if (hidden) return
    const next = () =>
      setSaid(
        said?.text ? { text: '', poked: false } : { text: deal<string>(egg ? EGG_MURMURS : MUTTERS), poked: false },
      )
    const timer = setTimeout(next, said === null ? FIRST_MS : said.text ? SHOW_MS : REST_MS)
    return () => clearTimeout(timer)
  }, [said, egg, hidden])

  /** 声と音は、つついた時だけ */
  const poke = async () => {
    const text = deal<string>(egg ? CRACKING : POKE_REPLIES)
    setSaid({ text, poked: true })
    await wakeAudio()
    effects.boing()
    void speak(text)
  }

  return (
    <div className="stroll" data-egg={egg || undefined} data-paused={hidden || undefined}>
      {/* 勝手に変わる文は、読み上げに知らせない。返事だけを、下の status で知らせる */}
      <p aria-hidden="true">{said?.text}</p>
      <button type="button" aria-label={egg ? 'たまごを つつく' : 'ポンを つつく'} onClick={() => void poke()}>
        <Pon form={look} pose={said?.poked && said.text ? 'shock' : 'stand'} holding={null} />
      </button>
      <span className="sr-only" role="status">
        {said?.poked ? said.text : ''}
      </span>
    </div>
  )
}
