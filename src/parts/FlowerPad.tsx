// はなまるを、自分の指でかく。丸が大きければ、花びらが付く
import { useRef, useState, type PointerEvent } from 'react'
import { petalsInk, spiralInk } from './strokes'

type Stroke = {
  path: string
  length: number
  left: number
  right: number
  top: number
  bottom: number
  x: number
  y: number
}
type Flower = { cx: number; cy: number; r: number; own: boolean }

type Props = {
  /** 'auto' にすると、代わりにかく */
  mode: 'draw' | 'auto'
  onFlower: () => void
  onTooSmall: () => void
}

/** 代わりにかく時の、紙のまん中の大きなはなまる */
const AUTO: Flower = { cx: 200, cy: 200, r: 100, own: false }

const pointOf = (event: PointerEvent<SVGSVGElement>) => {
  const box = event.currentTarget.getBoundingClientRect()
  return { x: event.clientX - box.left, y: event.clientY - box.top }
}

/** 指でかいた線が、丸と言えるほど大きいか */
export const isBigEnough = ({ length, left, right, top, bottom }: Omit<Stroke, 'path' | 'x' | 'y'>) =>
  length > 150 && Math.min(right - left, bottom - top) > 34

export function FlowerPad({ mode, onFlower, onTooSmall }: Props) {
  const drawing = useRef(false)
  const [stroke, setStroke] = useState<Stroke | null>(null)
  const [flower, setFlower] = useState<Flower | null>(null)

  const start = (event: PointerEvent<SVGSVGElement>) => {
    if (flower) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drawing.current = true
    const { x, y } = pointOf(event)
    setStroke({ path: `M${x} ${y}`, length: 0, left: x, right: x, top: y, bottom: y, x, y })
  }
  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (!drawing.current) return
    const { x, y } = pointOf(event)
    setStroke((last) => {
      if (!last) return last
      const step = Math.hypot(x - last.x, y - last.y)
      if (step < 3) return last
      return {
        path: `${last.path}L${x.toFixed(1)} ${y.toFixed(1)}`,
        length: last.length + step,
        left: Math.min(last.left, x),
        right: Math.max(last.right, x),
        top: Math.min(last.top, y),
        bottom: Math.max(last.bottom, y),
        x,
        y,
      }
    })
  }
  const finish = () => {
    if (!drawing.current || !stroke) return
    drawing.current = false
    if (!isBigEnough(stroke)) {
      setStroke(null)
      onTooSmall()
      return
    }
    const { left, right, top, bottom } = stroke
    const r = Math.max(right - left, bottom - top) / 2 + 8
    setFlower({ cx: (left + right) / 2, cy: (top + bottom) / 2, r, own: true })
  }

  if (mode === 'auto' && !flower)
    return (
      <svg className="pad" viewBox="0 0 400 400" aria-hidden="true">
        <Bloom flower={AUTO} onDone={onFlower} />
      </svg>
    )
  return (
    <svg
      className="pad"
      role="img"
      aria-label="ここに ゆびで はなまるを かく"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={finish}
    >
      {stroke && <path d={stroke.path} />}
      {flower && <Bloom flower={flower} onDone={onFlower} />}
    </svg>
  )
}

function Bloom({ flower: { cx, cy, r, own }, onDone }: { flower: Flower; onDone: () => void }) {
  return (
    <>
      {!own && <path className="draw" d={spiralInk(cx, cy, r * 0.86)} pathLength="100" />}
      <path className={own ? 'draw' : 'draw later'} d={petalsInk(cx, cy, r)} pathLength="100" onAnimationEnd={onDone} />
    </>
  )
}
