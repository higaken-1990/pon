import type { Line, Teaching, ThinkingQuestion } from '../types'

export type Entry = {
  story: string
  text: string
  hint: string
  oops: string
  reason?: string
  passage?: string
}

export type BankSkill = {
  id: string
  teaching: Teaching
  /** 1行ずつ考える問題の、考えの進み方。chain: 上から順に ／ join: 前の全部を合わせて最後の行。無ければ、ただの並び */
  flow?: 'chain' | 'join'
  entries: readonly Entry[]
}

const MARKED = /\{([^=}]*)=([^|}]*)[^}]*\}/g
const CHOICES = /\{[^}]*\|[^}]*\}/g

const layoutOf = (text: string): ThinkingQuestion['layout'] =>
  text.startsWith('＞') ? 'rows' : text.startsWith('＝') ? 'equation' : 'sentence'

/** 最後の行だけを下の段に置く */
export const joined = (count: number) => [Array.from({ length: count - 1 }, (_, index) => index), [count - 1]]

/** 書き方が壊れていたら、どの問題かが分かる文で止める */
export function toQuestion(entry: Entry, skillId: string, flow?: BankSkill['flow']): ThinkingQuestion {
  const fail = (why: string): never => {
    throw new Error(`${skillId}: ${why}: ${entry.text}`)
  }
  const cells = entry.text.replace(/^[＞＝]/, '').split('/')
  const marks = cells.flatMap((cell) => cell.match(CHOICES) ?? [])
  if (marks.length === 0) fail('まちがいの { } が無い')
  if (marks.length > 1) fail('まちがいの { } が2つ以上ある')

  const wrongAt = cells.findIndex((cell) => cell.search(CHOICES) >= 0)
  if (cells.slice(0, wrongAt).some((cell) => cell.includes('{'))) fail('まちがいより前に { } がある')

  const shownCell = (cells[wrongAt] ?? '').split('~')[0] ?? ''
  const mark = shownCell.match(CHOICES)?.[0] ?? fail('選択肢の { } は、声（~の後ろ）でなく字の側に書く')
  const words = mark.slice(1, -1).split(/[=|]/)
  if (!/^\{[^=|{]*=[^=]*\}$/.test(mark)) fail('{ポン=正しい|ほか|ほか} の形でない')
  if (words.length !== 4) fail('選択肢が4つでない')
  if (words[0] === words[1]) fail('ポンの答えと正しい答えが同じ')
  if (new Set(words).size !== 4) fail('同じ選択肢がある')

  const lineFrom = (cell: string, replacement: '$1' | '$2'): Line => {
    const filled = cell.replace(MARKED, replacement)
    if (/[{}|＞＝]/.test(filled)) fail('{ } や ＞＝ の書き方が壊れている')
    const [text = '', voice] = filled.split('~')
    return { text, voice: voice || text }
  }

  return {
    form: 'thinking',
    layout: layoutOf(entry.text),
    story: entry.story,
    good: cells.map((cell) => lineFrom(cell, '$2')),
    pon: cells.map((cell) => lineFrom(cell, '$1')),
    ...(flow && { chained: true }),
    ...(flow === 'join' && { arrange: joined(cells.length) }),
    wrongAt,
    choices: words.map((word) => shownCell.replace(mark, () => word)),
    hint: entry.hint,
    oops: entry.oops,
    ...(entry.reason !== undefined && { reason: entry.reason }),
    ...(entry.passage !== undefined && { figure: { type: 'passage', text: entry.passage } }),
  }
}
