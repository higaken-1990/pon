import { expect, fn, waitFor } from 'storybook/test'
import preview from '../../.storybook/preview'
import { anchored } from '../lessons/marked'
import type { Line } from '../lessons/types'
import { Thinking } from './Thinking'

const marked = (text: string): Line => ({ ...anchored(text), voice: text })
const plain = (text: string): Line => ({ text, voice: text })

const split = marked('5を {a:2}と {b:3}に わける')
const ten = marked('8に {>a:2}を たして {c:10}')

const meta = preview.meta({
  component: Thinking,
  args: {
    layout: 'rows',
    tiers: [[0], [1], [2]],
    chained: false,
    reading: null,
    onCircle: fn((row: number) => row === 2),
    rows: [
      { line: split, state: 'written' },
      { line: ten, state: 'written' },
      { line: marked('{>c:10}と 5で 15'), state: 'written' },
    ],
  },
})

/** 使った言葉から、使われた所へ矢印を引く */
export const Written = meta.story({
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('.arrows .tip')).toHaveLength(2))
    await userEvent.click(canvas.getByRole('button', { name: '10と 5で 15' }))
    await expect(args.onCircle).toHaveBeenLastCalledWith(2)
  },
})

/** 赤ペンで書き直すと、足りなかった矢印も赤で引く */
export const Mended = meta.story({
  args: {
    onCircle: undefined,
    rows: [
      { line: split, state: 'written' },
      { line: ten, state: 'written' },
      { line: marked('{>c:10}と {>b:3}で 13'), was: '10と 5で 15', state: 'mended' },
    ],
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('.arrows .pen .tip')).toHaveLength(2))
  },
})

/** 国語の文は、縦に書く */
export const Sentence = meta.story({
  args: {
    layout: 'sentence',
    rows: [
      { line: plain('ぼくは'), state: 'written' },
      { line: plain('こうえんえ'), state: 'circled' },
      { line: plain('いったよ。'), state: 'written' },
    ],
  },
})
