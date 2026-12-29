// 進行の様子（Page）から、画面に出す行の形を作る
import { differs, type Page } from '../../game/game'
import type { ColumnQuestion, ThinkingQuestion } from '../../lessons/types'
import type { DigitCell } from '../../parts/ColumnSum'
import type { Row } from '../../parts/Thinking'

/** その行が、もう赤で書き直されているか */
function isMended({ question, corrected, found, mended }: Page, index: number) {
  if (!differs(question, index)) return false
  return (corrected && index === found) || (mended !== null && index < mended)
}

function stateOf(page: Page, index: number): Row['state'] {
  if (isMended(page, index)) return 'mended'
  if (index >= page.written) return 'blank'
  return index === page.found ? 'circled' : 'written'
}

export const rowsOf = (page: Page, question: ThinkingQuestion): Row[] =>
  question.pon.flatMap((pon, index) => {
    const good = question.good[index]
    const state = stateOf(page, index)
    if (state !== 'mended' || !good) return { line: pon, state }
    return { line: good, was: pon.text, state }
  })

export const cellsOf = (page: Page, question: ColumnQuestion): DigitCell[] =>
  question.pon.flatMap((pon, index) => {
    const good = question.good[index]
    const state = stateOf(page, index)
    if (!good) return []
    // 数字は合っていて、くり上がりだけ忘れていることがある。左の位を直した時に、書き足す
    const carryMended = page.corrected && index < (page.found ?? 0) && pon.carry !== good.carry
    if (state !== 'mended') return { digit: carryMended ? good : pon, state, carryMended }
    return { digit: good, was: pon.digit, state, carryMended: good.carry !== pon.carry }
  })

export const tiersOf = (question: ThinkingQuestion) => question.arrange ?? question.good.map((_, index) => [index])

/** 見直したり、教えたりできる間だけ「よむ」を出す */
export const canReread = ({ phase }: Page) => ['asking', 'waiting', 'lost', 'choosing', 'teaching'].includes(phase)
/** わかりにくいと伝えられる時 */
export const canTell = (page: Page) => canReread(page) || page.phase === 'praise' || page.phase === 'ready'
export const canHurry = ({ phase, fast }: Page) => !fast && ['opening', 'writing', 'rewriting'].includes(phase)

const CIRCLING = ['writing', 'asking', 'waiting', 'lost']
export const canCircle = ({ phase }: Page) => CIRCLING.includes(phase)

/** 育つ間は、ポンを大きく見せる */
export const isGrowing = ({ phase, grown }: Page) => ['egg', 'growing', 'snack'].includes(phase) || grown !== null
