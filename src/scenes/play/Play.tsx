import { useState } from 'react'
import type { Fight, Game, Page } from '../../game/game'
import { gaugeOf, type CourseProgress } from '../../game/growth'
import { gaugeText } from '../../game/lines'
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

/** 親玉との勝負の様子。残りのまちがいと、げんき */
const Fighting = ({ fight: { left, hearts } }: { fight: Fight }) => (
  <p className="fighting">
    あと {left}こ
    <span role="img" aria-label={`げんき ${hearts}`}>
      {[1, 2, 3, 4, 5].map((heart) => (
        <svg key={heart} viewBox="0 0 24 22" data-left={heart <= hearts}>
          <path d="M12 20Q1 12 3 6Q6 0 12 6Q18 0 21 6Q23 12 12 20z" />
        </svg>
      ))}
    </span>
  </p>
)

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
        {!page.fight && <p className="gauge">{gaugeText(gaugeOf(progress))}</p>}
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
      <button
        type="button"
        className="poke"
        aria-label={page.phase === 'egg' ? 'たまごを つつく' : 'ポンを つつく'}
        onClick={() => game.poke()}
      >
        <Pon
          key={page.say.id}
          form={page.look}
          pose={page.say.pose}
          holding={isGrowing(page) || page.fight ? null : holding}
          size={page.fight ? 0.4 + page.fight.left * 0.06 : 1}
        />
      </button>
      {page.fight && <Fighting fight={page.fight} />}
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
