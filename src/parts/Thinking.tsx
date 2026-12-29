// ポンの考え。1行ずつの考えは矢印でつなぎ、国語の文は縦に書く
import type { Anchor, Line, Rich, RichPart } from '../lessons/types'
import { Arrows, type Link } from './Arrows'
import { InkLoop, InkStrike } from './Ink'
import { renderPart, RichText } from './RichText'

export type Row = {
  line: Line
  /** 赤ペンで消された、前の文 */
  was?: Rich
  /** blank: まだ書いていない ／ circled: 赤で囲まれた ／ mended: 赤で書き直された */
  state: 'blank' | 'written' | 'circled' | 'mended'
}

type Props = {
  layout: 'rows' | 'sentence' | 'equation'
  rows: readonly Row[]
  /** 段ごとの、行の番号 */
  tiers: readonly (readonly number[])[]
  /** 言葉ごとの印が無くても、上の段から次の段へ矢印をつなぐ */
  chained: boolean
  /** いま読んでいる行 */
  reading: number | null
  /** 囲んだ所が合っていれば true。無ければ、囲めない */
  onCircle?: ((row: number) => boolean) | undefined
}

const isAnchor = (part: RichPart | Anchor): part is Anchor => typeof part === 'object' && part.type === 'anchor'
const anchorsOf = (row: Row | undefined) =>
  (row && row.state !== 'blank' ? (row.line.marked ?? []) : []).filter(isAnchor)

/** いま引ける矢印。囲んだ行から出るもの、書き直した行へ入るものは赤 */
export function linksOf(rows: readonly Row[], tiers: readonly (readonly number[])[], chained: boolean): Link[] {
  const red = (from: number, to: number) => rows[from]?.state === 'circled' || rows[to]?.state === 'mended'
  const words = rows.flatMap((row, to) =>
    anchorsOf(row).flatMap((target) => {
      const from = rows.findIndex((other) => anchorsOf(other).some((anchor) => anchor.from === target.to))
      return target.to && from >= 0 ? { from: target.to, to: target.to, red: red(from, to) } : []
    }),
  )
  if (!chained) return words
  const written = (index: number) => rows[index]?.state !== 'blank'
  return tiers
    .slice(1)
    .flatMap((tier, above) =>
      tier
        .slice(0, 1)
        .flatMap((to) =>
          (tiers[above] ?? [])
            .filter((from) => written(from) && written(to))
            .map((from) => ({ from: `row${from}`, to: `row${to}`, red: red(from, to) })),
        ),
    )
}

const Words = ({ line }: { line: Line }) =>
  line.marked ? (
    <>
      {line.marked.map((part, index) =>
        isAnchor(part) ? (
          <span key={index} data-from={part.from} data-to={part.to}>
            <RichText text={part.parts} />
          </span>
        ) : (
          renderPart(part, index)
        ),
      )}
    </>
  ) : (
    <RichText text={line.text} />
  )

/** 「ちがうよ」と首をふる */
export function shakeNo(element: Element) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  element.animate({ transform: ['none', 'translateX(-6px)', 'translateX(6px)', 'translateX(-4px)', 'none'] }, 350)
}

export function Thinking({ layout, rows, tiers, chained, reading, onCircle }: Props) {
  const piece = (index: number) => {
    const row = rows[index]
    if (!row) return null
    const { line, was, state } = row
    return (
      <button
        key={index}
        type="button"
        className="line"
        data-state={state}
        data-reading={reading === index}
        disabled={!onCircle || state === 'blank'}
        onClick={(event) => {
          if (!onCircle?.(index)) shakeNo(event.currentTarget)
        }}
      >
        <span className="words" data-words={`row${index}`} data-measure={layout === 'sentence' ? undefined : 'wide'}>
          {was !== undefined && (
            <s>
              <span className="text">
                <RichText text={was} />
              </span>
              <InkStrike />
            </s>
          )}
          {state === 'mended' ? (
            <ins key="mended">
              <Words line={line} />
            </ins>
          ) : (
            <span className="text">
              <Words line={line} />
            </span>
          )}
          {state === 'circled' && <InkLoop />}
        </span>
      </button>
    )
  }
  if (layout !== 'rows')
    return (
      <div className={layout === 'sentence' ? 'sentence' : 'equation'} data-measure="both">
        {rows.map((_, index) => piece(index))}
      </div>
    )
  const links = linksOf(rows, tiers, chained)
  const flows = chained || rows.some(({ line }) => line.marked)
  return (
    <ol className="think" data-flows={flows} data-measure="stack">
      {tiers.map((tier, depth) => (
        <li key={depth} className="tier" data-depth={depth} data-wide={tier.length > 1}>
          {tier.map(piece)}
        </li>
      ))}
      {flows && <Arrows links={links} />}
    </ol>
  )
}
