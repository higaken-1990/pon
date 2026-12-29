// 筆算。右の位から書く。くり上がりは、次の位の上に小さく書く
import type { ColumnQuestion, Digit } from '../lessons/types'
import { InkLoop, InkStrike } from './Ink'
import { shakeNo, type Row } from './Thinking'

export type DigitCell = {
  digit: Digit
  was?: number
  state: Row['state']
  /** くり上がりを、赤ペンで直した */
  carryMended: boolean
}

type Props = {
  question: Pick<ColumnQuestion, 'a' | 'b' | 'operator'>
  /** 右の位から */
  cells: readonly DigitCell[]
  reading: number | null
  onCircle?: ((place: number) => boolean) | undefined
}

const PLACES = ['一', '十', '百', '千', '一万']

export function ColumnSum({ question: { a, b, operator }, cells, reading, onCircle }: Props) {
  const width = Math.max(String(a).length, String(b).length + 1, cells.length)
  // 左の位から並べる
  const places = Array.from({ length: width }, (_, index) => width - 1 - index)
  const digitOf = (value: number, place: number) => String(value).at(-1 - place) ?? ''
  return (
    <div className="sum" data-places={width} data-measure="inside">
      {places.map((place) => {
        const before = cells[place - 1]
        const carried = before && before.state !== 'blank' && before.digit.carry > 0 && place < String(a).length
        return (
          <span key={`c${place}`} className="carried" data-red={before?.carryMended}>
            {carried ? before.digit.carry : ''}
          </span>
        )
      })}
      {places.map((place) => (
        <span key={`a${place}`}>{digitOf(a, place)}</span>
      ))}
      {places.map((place) => (
        <span key={`b${place}`} className="lower">
          {place === String(b).length ? operator : digitOf(b, place)}
        </span>
      ))}
      {places.map((place) => {
        const cell = cells[place]
        if (!cell) return <span key={`d${place}`} />
        const { digit, was, state } = cell
        return (
          <button
            key={`d${place}`}
            type="button"
            className="line digit"
            data-state={state}
            data-reading={reading === place}
            disabled={!onCircle || state === 'blank'}
            aria-label={was === undefined ? `${PLACES[place]}の くらいの ${digit.digit}` : undefined}
            onClick={(event) => {
              if (!onCircle?.(place)) shakeNo(event.currentTarget)
            }}
          >
            <span className="words">
              {was !== undefined && (
                <s>
                  <span className="text">{was}</span>
                  <InkStrike />
                </s>
              )}
              {state === 'mended' ? <ins>{digit.digit}</ins> : <span className="text">{digit.digit}</span>}
              {state === 'circled' && <InkLoop />}
            </span>
          </button>
        )
      })}
    </div>
  )
}
