// 子どもに見せる文の決まり。教科のテストから使う
import { expect } from 'vitest'
import { forFirstGrade } from '../src/lessons/kana'
import { plain } from '../src/lessons/rich'
import type { Rich } from '../src/lessons/types'
import { toSpeech } from '../src/sound/reading'
import KANJI from './kanji.json'

/** 学年別漢字配当表（1年 80字、2年 160字、3年 200字） */
export { KANJI }

/** 声の印 ‹ › と切れ目 | を外した、画面に出る文 */
export const shown = (text: Rich) => plain(text).replace(/[‹›]/g, '').replaceAll('|', ' ')

/** その学年までに習う漢字だけか */
export function expectKnownKanji(text: Rich, grade: 1 | 3) {
  const known = grade === 1 ? KANJI[1] : KANJI[1] + KANJI[2] + KANJI[3]
  const target = grade === 1 ? forFirstGrade(plain(text)) : plain(text)
  const unknown = [...target].filter((c) => /[一-龥]/.test(c) && !known.includes(c))
  expect(unknown, `習っていない漢字がある: ${target}`).toEqual([])
}

/** 日本語の声が読めない字（数字・英字・記号）が残らないか。‹ › の中は英語の声が読むので除く */
export function expectSpeakable(text: string) {
  const speech = toSpeech(text.replace(/‹[^‹›]*›/g, ''))
  expect(speech, `声が読めない字がある: ${text}`).not.toMatch(/[0-9０-９A-Za-z＋－×÷＝<>□‹›]|。\s*？|？\s*。|undefined/)
}

// 11種類の画面サイズで枠に入ると確かめた長さ。超える文を足す時は、短くするか、画面で確かめて上げる
const MAX = { 選択肢: 30, わけ: 38, せりふ: 52, 問題: 62, 考え: 30, 文章: 85 } as const

/** 枠に入る長さか。英字は幅がせまいので 0.6字と数える */
export function expectFits(place: keyof typeof MAX, text: Rich) {
  const target = shown(text)
  const english = /[a-z]/i.test(target)
  const width = Math.ceil([...target].reduce((sum, c) => sum + (english && /[a-z ,.'?]/i.test(c) ? 0.6 : 1), 0))
  expect(width, `${place}が長すぎて枠に入らない: ${target}`).toBeLessThanOrEqual(MAX[place])
}
