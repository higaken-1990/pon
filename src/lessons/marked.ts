import type { Anchor, Line } from './types'

const MARK = /^\{(?:>(\w))?(\w)?:(.*)\}$/

/** {a:ここから}・{>a:ここで使う}・{>ab:a を使って、b へ渡す} を読み解く。印が無ければ marked は付けない */
export function anchored(source: string): { text: string; marked?: NonNullable<Line['marked']> } {
  const marked = source
    .split(/(\{[^{}:]*:[^{}]*\})/)
    .filter(Boolean)
    .map((piece): string | Anchor => {
      const [, to, from, word] = piece.match(MARK) ?? []
      return word && (to || from) ? { type: 'anchor', ...(to && { to }), ...(from && { from }), parts: [word] } : piece
    })
  const text = marked.map((piece) => (typeof piece === 'string' ? piece : piece.parts.join(''))).join('')
  if (/[{}]/.test(text)) throw new Error(`矢印の印の書き方が壊れている: ${source}`)
  return marked.some((piece) => typeof piece !== 'string') ? { text, marked } : { text }
}
