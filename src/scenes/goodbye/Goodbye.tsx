import { useEffect, useState } from 'react'
import type { Game, Page } from '../../game/game'
import { gaugeOf, type CourseProgress } from '../../game/growth'
import { helpedInTotal, helpedToday } from '../../game/homework'
import { gaugeText } from '../../game/lines'
import type { SaveData } from '../../game/save'
import { morningState, shouldAsk, turnOn } from '../../morning'
import { InkButton } from '../../parts/InkButton'
import { Pon } from '../../parts/Pon'
import { petalsInk, spiralInk } from '../../parts/strokes'
import { SoundButton } from '../SoundButton'

type Props = {
  page: Page
  game: Game
  save: SaveData
  progress: CourseProgress
  onBook: () => void
  onHomework: (() => void) | null
}

/** 並べて見せる はなまるの数。多い日は数字だけが増える */
const MOST = 20
const SMALL = Array.from({ length: MOST }, () => ({ spiral: spiralInk(30, 30, 14), petals: petalsInk(30, 30, 17) }))

/** 次の朝にお知らせが届くか。まだ許しを聞いていない端末では、ここで聞く */
function useMorning(playedOn: string | undefined): boolean {
  const [coming, setComing] = useState(() => morningState() === 'on' || shouldAsk())
  useEffect(() => {
    if (!playedOn || !shouldAsk()) return
    void turnOn(playedOn).then(setComing, () => setComing(false))
  }, [playedOn])
  return coming
}

export function Goodbye({ page, game, save, progress, onBook, onHomework }: Props) {
  const today = helpedToday(save.log)
  const total = helpedInTotal(save.courses)
  const coming = useMorning(today > 0 ? save.log?.date : undefined)
  return (
    <main className="goodbye">
      <header className="bar">
        <InkButton tone="link" onPress={() => game.close()}>
          ひょうしへ
        </InkButton>
        <SoundButton />
      </header>
      <section className="tally">
        {today > 0 ? (
          <>
            <h1>
              きょうは <b>{today}</b>もん おしえた！
            </h1>
            <div className="flowers" aria-hidden="true">
              {SMALL.slice(0, today).map(({ spiral, petals }, index) => (
                <svg key={index} viewBox="0 0 60 60">
                  <path d={spiral} />
                  <path d={petals} />
                </svg>
              ))}
            </div>
            {total > today && <p>いままでに ぜんぶで {total}もん</p>}
            {coming && <p>あしたの あさ 7じに、きょうの じまんを とどけるよ！</p>}
          </>
        ) : (
          <h1>きょうは おしまい</h1>
        )}
        <p>{gaugeText(gaugeOf(progress))}</p>
      </section>
      <div className="walk">
        <button type="button" className="poke" aria-label="ポンを つつく" onClick={() => game.poke()}>
          <Pon form={page.look} pose={page.say.pose === 'shock' ? 'shock' : 'stand'} holding={null} />
        </button>
        <p role="status">{page.say.text}</p>
      </div>
      <div className="after">
        <InkButton tone="main" onPress={() => void game.next()}>
          もっと やる！
        </InkButton>
        <div className="links">
          {onHomework && (
            <InkButton tone="link" onPress={onHomework}>
              しゅくだいの かみを つくる
            </InkButton>
          )}
          <InkButton tone="link" onPress={onBook}>
            ポンずかん
          </InkButton>
        </div>
      </div>
    </main>
  )
}
