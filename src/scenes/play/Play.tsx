import { useState } from 'react'
import type { Game, Page } from '../../game/game'
import { growthGauge, type CourseProgress } from '../../game/growth'
import type { Course } from '../../lessons/types'
import { Bubble } from '../../parts/Bubble'
import { FlowerPad } from '../../parts/FlowerPad'
import { HandIcon } from '../../parts/HandIcon'
import { InkButton } from '../../parts/InkButton'
import { Pon } from '../../parts/Pon'
import { Rain } from '../../parts/Rain'
import { RichText } from '../../parts/RichText'
import { useFit } from '../../parts/useFit'
import { SoundButton } from '../SoundButton'
import { Board } from './Board'
import { Tool } from './Tool'
import { canHurry, canReread, canTell, isGrowing } from './view'

type Props = { page: Page; game: Game; course: Course; progress: CourseProgress; onBook: () => void; canSend: boolean }

/** 育つまで、あといくつか。はなまるの数で見せる */
function Gauge({ progress }: { progress: CourseProgress }) {
  const { remaining } = growthGauge(progress)
  return <p className="gauge">{remaining === null ? 'さいごまで そだった！' : `あと ${remaining}かいで そだつ`}</p>
}

/** 上へはらったら、次のページへ */
function useSwipeUp(onSwipe: () => void) {
  const [from, setFrom] = useState<{ x: number; y: number } | null>(null)
  return {
    onPointerDown: (event: React.PointerEvent) => setFrom({ x: event.clientX, y: event.clientY }),
    onPointerUp: (event: React.PointerEvent) => {
      if (from && from.y - event.clientY > 70 && Math.abs(event.clientX - from.x) < 60) onSwipe()
      setFrom(null)
    },
  }
}

export function Play({ page, game, course, progress, onBook, canSend }: Props) {
  const [auto, setAuto] = useState(0)
  const swipe = useSwipeUp(() => page.phase === 'ready' && void game.next())
  const say = useFit<HTMLDivElement>(page.say.id)
  const holding = page.phase === 'opening' && page.say.pose === 'trip' ? null : page.thing
  return (
    <main className="play" data-growing={isGrowing(page)} {...swipe}>
      <header className="bar">
        <InkButton tone="link" onPress={() => void game.goodbye()}>
          <HandIcon name="leave" />
          <span className="with-icon">おわる</span>
        </InkButton>
        <Gauge progress={progress} />
        {canHurry(page) && (
          <InkButton tone="small" onPress={() => game.hurry()}>
            はやく ▶▶
          </InkButton>
        )}
        {canReread(page) && (
          <InkButton tone="small" onPress={() => void game.reread()}>
            ゆっくり よむ
          </InkButton>
        )}
        {canSend && canTell(page) && (
          <InkButton tone="small" disabled={page.toldUnclear} onPress={() => game.unclear()}>
            {page.toldUnclear ? 'つたえたよ' : 'わかりにくい'}
          </InkButton>
        )}
        <SoundButton />
      </header>
      <button type="button" className="poke" aria-label="ポンを つつく" onClick={() => game.poke()}>
        <Pon key={page.say.id} form={page.look} pose={page.say.pose} holding={isGrowing(page) ? null : holding} />
      </button>
      <div className="says" ref={say}>
        <Bubble>
          <RichText text={page.say.text} />
        </Bubble>
      </div>
      {page.grown && (
        <p className="grown">
          <b>{page.grown.name}</b>
          {page.grown.how}
        </p>
      )}
      <Board page={page} game={game}>
        {['praise', 'ready'].includes(page.phase) && page.byChild && (
          <FlowerPad
            key={page.id}
            mode={auto === page.id ? 'auto' : 'draw'}
            onFlower={() => void game.flower()}
            onTooSmall={() => game.tooSmall()}
          />
        )}
      </Board>
      <Tool
        page={page}
        game={game}
        course={course}
        progress={progress}
        auto={auto === page.id}
        onAuto={() => setAuto(page.id)}
        onBook={onBook}
      />
      {page.say.pose === 'trip' && <Rain key={page.say.id} thing={page.thing} />}
    </main>
  )
}
