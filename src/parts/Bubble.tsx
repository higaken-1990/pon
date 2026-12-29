import { useMemo, useRef } from 'react'
import { InkFrame } from './Ink'
import { useParentSize } from './useParentSize'

/** しっぽ。ポンが横にいる時と下にいる時の2つを置き、CSS が片方だけ見せる */
function Tails() {
  const ref = useRef<SVGSVGElement>(null)
  const size = useParentSize(ref)
  const tails = useMemo(() => {
    if (!size) return []
    const { w, h } = size
    return [
      { side: 'aside', d: `M5 ${h * 0.5}Q-5 ${h * 0.6} -15 ${h * 0.62}Q-6 ${h * 0.72} 5 ${h * 0.72}` },
      {
        side: 'below',
        d: `M${w * 0.42} ${h - 5}Q${w * 0.44} ${h + 8} ${w * 0.4} ${h + 18}Q${w * 0.5} ${h + 10} ${w * 0.52} ${h - 5}`,
      },
    ]
  }, [size])
  return (
    <svg ref={ref} className="ink tails" aria-hidden="true">
      {tails.map(({ side, d }) => (
        <g key={side} data-side={side}>
          <path className="paper" d={d} />
          <path d={d} />
        </g>
      ))}
    </svg>
  )
}

/** ポンのせりふ */
export const Bubble = ({ children }: { children: React.ReactNode }) => (
  <div className="bubble">
    <InkFrame tone="pencil" />
    <Tails />
    <p role="status">{children}</p>
  </div>
)
