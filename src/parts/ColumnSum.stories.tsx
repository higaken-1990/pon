import { expect, fn } from 'storybook/test'
import preview from '../../.storybook/preview'
import { ColumnSum } from './ColumnSum'

const digit = (value: number, carry = 0) => ({ digit: value, carry, voice: String(value) })

const meta = preview.meta({
  component: ColumnSum,
  args: {
    question: { a: 44, b: 7, operator: '×' },
    reading: null,
    onCircle: fn(() => true),
    cells: [
      { digit: digit(8), state: 'written', carryMended: false },
      { digit: digit(8), state: 'circled', carryMended: false },
      { digit: digit(2), state: 'written', carryMended: false },
    ],
  },
})

export const Circled = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '十の くらいの 8' }))
    await expect(args.onCircle).toHaveBeenLastCalledWith(1)
  },
})

/** 忘れていたくり上がりも、赤ペンで書き足す */
export const Mended = meta.story({
  args: {
    onCircle: undefined,
    cells: [
      { digit: digit(8, 2), state: 'written', carryMended: true },
      { digit: digit(0, 3), was: 8, state: 'mended', carryMended: true },
      { digit: digit(3), was: 2, state: 'mended', carryMended: false },
    ],
  },
})
