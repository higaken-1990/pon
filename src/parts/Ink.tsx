// 親に重ねる、手描きの線。親は position: relative にしておく
import { useMemo, useRef } from 'react'
import { boxInk, loopInk, strikeInk } from './strokes'
import { useParentSize, type Size } from './useParentSize'

/** 同じ線を少しずらして2度引いた線 */
export const Twice = ({ draw }: { draw: () => string }) => (
  <>
    <path d={draw()} pathLength="100" />
    <path className="thin" d={draw()} pathLength="100" />
  </>
)

function useInk<T>(make: (size: Size) => T) {
  const ref = useRef<SVGSVGElement>(null)
  const size = useParentSize(ref)
  // 形は毎回変わるので、大きさが同じ間は引き直さない
  // oxlint-disable-next-line react/exhaustive-deps
  const drawn = useMemo(() => size && make(size), [size])
  return { ref, drawn }
}

const classNames = { pencil: 'ink frame', pen: 'ink frame pen', filled: 'ink frame pen filled' }

/** 四角い枠。filled は赤ペンでぬりつぶす */
export function InkFrame({ tone }: { tone: keyof typeof classNames }) {
  const { ref, drawn } = useInk(({ w, h }) => ({
    paper: boxInk(w, h),
    line: <Twice draw={() => boxInk(w, h)} />,
  }))
  return (
    <svg ref={ref} className={classNames[tone]} aria-hidden="true">
      {drawn && (
        <>
          <path className="paper" d={drawn.paper} />
          {drawn.line}
        </>
      )}
    </svg>
  )
}

export function InkLoop() {
  const { ref, drawn } = useInk(({ w, h }) => <Twice draw={() => loopInk(w + 16, h + 4)} />)
  return (
    <svg ref={ref} className="ink pen loop" aria-hidden="true">
      {drawn}
    </svg>
  )
}

export function InkStrike() {
  const { ref, drawn } = useInk(({ w, h }) => <Twice draw={() => strikeInk(w, h)} />)
  return (
    <svg ref={ref} className="ink pen strike" aria-hidden="true">
      {drawn}
    </svg>
  )
}
