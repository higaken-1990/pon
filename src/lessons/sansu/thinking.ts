// 手順は 小学校学習指導要領解説 算数編（平成29年告示）に合わせる
import { redraw } from '../random'
import { anchored } from '../marked'
import type { Line, Rich, ThinkingQuestion } from '../types'

/**
 * 声を省くと、式の「＝」を「は」と読む。
 * 矢印の印の書き方は marked.ts。{a:12} と {>a:12} が矢印でつながる
 */
export const line = (source: string, voice?: string): Line => {
  const { text, marked } = anchored(source)
  return { text, voice: voice ?? `${text.replace('＝', 'は ')}！`, ...(marked && { marked }) }
}

export type Draft = Pick<ThinkingQuestion, 'story' | 'good' | 'arrange' | 'wrongAt' | 'hint' | 'oops' | 'figure'> & {
  /** ポンがまちがえた行。null は正しい行と同じ */
  slips: readonly (Line | null)[]
  /** 正しい答えとポンの答えのほかの選択肢 */
  decoys: readonly Rich[]
}

function textAt(lines: readonly Line[], index: number): Rich {
  const found = lines[index]
  if (!found) throw new Error(`${index} 行目が無い`)
  return found.text
}

const unique = (choices: readonly Rich[]) => [
  ...new Map(choices.map((choice) => [JSON.stringify(choice), choice])).values(),
]

/** draw が null を返すか、選択肢が4つにならない数の時は、引き直す */
export function thinkingQuestion(draw: () => Draft | null): ThinkingQuestion {
  return redraw(() => {
    const draft = draw()
    if (!draft) return null
    const { slips, decoys, ...question } = draft
    const pon = question.good.map((good, index) => slips[index] ?? good)
    const choices = unique([textAt(question.good, question.wrongAt), textAt(pon, question.wrongAt), ...decoys])
    return choices.length === 4 ? { form: 'thinking', layout: 'rows', ...question, pon, choices } : null
  })
}
