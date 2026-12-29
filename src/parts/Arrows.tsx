// 考えの行と行をつなぐ矢印。親（.think）の中の data-row と data-from / data-to を探して引く
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { arrowInk, lineInk, type Box } from './strokes'
import { Twice } from './Ink'

type Drawn = { key: string; red: boolean; under: ReactNode; shaft: ReactNode; tip: string }

export type Link = { from: string; to: string; red: boolean }

/** 回転や拡大に左右されないよう、置いた場所どうしの差で測る */
function measure(board: HTMLElement) {
  const outer = board.getBoundingClientRect()
  const scale = outer.width / board.offsetWidth || 1
  return (element: Element): Box => {
    const box = element.getBoundingClientRect()
    return {
      left: (box.left - outer.left) / scale,
      right: (box.right - outer.left) / scale,
      top: (box.top - outer.top) / scale,
      bottom: (box.bottom - outer.top) / scale,
    }
  }
}

function draw(board: HTMLElement, links: readonly Link[]): Drawn[] {
  const boxOf = measure(board)
  const words = [...board.querySelectorAll('[data-words]')]
  return links.flatMap(({ from, to, red }) => {
    const source = board.querySelector(`[data-from="${from}"]`) ?? board.querySelector(`[data-words="${from}"]`)
    const target = board.querySelector(`[data-to="${to}"]`) ?? board.querySelector(`[data-words="${to}"]`)
    const sourceRow = source?.closest('[data-words]')
    const targetRow = target?.closest('[data-words]')
    if (!source || !target || !sourceRow || !targetRow) return []
    const a = boxOf(source)
    // 行どうしをつなぐ時は、行の頭のほうから出す。言葉の途中には下線も引く
    const wholeRow = source === sourceRow
    const start = wholeRow ? { ...a, right: a.left + Math.min(a.right - a.left, 90) } : a
    const b = boxOf(target)
    const row = boxOf(targetRow)
    const end = { ...b, top: row.top, right: target === targetRow ? b.left + Math.min(b.right - b.left, 90) : b.right }
    const between = words.filter((each) => each !== sourceRow && each !== targetRow).map(boxOf)
    // 同じ行に入るもう1本より右に入るなら、右から回ると交わらない
    const others = [...targetRow.querySelectorAll('[data-to]')].filter((each) => each !== target).map(boxOf)
    const detour = others.some(({ left }) => left < b.left) ? 'right' : 'left'
    const { shaft, tip } = arrowInk(start, end, between, board.offsetWidth, detour)
    return {
      key: `${from}-${to}-${red}`,
      red,
      under: !wholeRow && <Twice draw={() => lineInk(a.left, a.bottom + 1, a.right, a.bottom + 1, 1.2)} />,
      shaft: <Twice draw={() => shaft} />,
      tip,
    }
  })
}

export function Arrows({ links }: { links: readonly Link[] }) {
  const ref = useRef<SVGSVGElement>(null)
  const [drawn, setDrawn] = useState<readonly Drawn[]>([])
  const content = JSON.stringify(links)
  useEffect(() => {
    const board = ref.current?.parentElement
    if (!board) return
    const watcher = new ResizeObserver(() => setDrawn(draw(board, JSON.parse(content))))
    for (const each of [board, ...board.querySelectorAll('[data-words]')]) watcher.observe(each)
    return () => watcher.disconnect()
  }, [content])
  return (
    <svg ref={ref} className="ink arrows" aria-hidden="true">
      {drawn.map(({ key, red, under, shaft, tip }) => (
        <g key={key} className={red ? 'pen' : undefined}>
          <g className="under">{under}</g>
          {shaft}
          <path className="tip" d={tip} />
        </g>
      ))}
    </svg>
  )
}
