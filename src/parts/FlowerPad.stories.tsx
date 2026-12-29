import { expect, fn, waitFor } from 'storybook/test'
import preview from '../../.storybook/preview'
import { FlowerPad } from './FlowerPad'

const meta = preview.meta({ component: FlowerPad, args: { mode: 'draw', onFlower: fn(), onTooSmall: fn() } })

/** 指で丸をかく紙 */
export const Drawing = meta.story({})

/** 代わりにかいてもらう */
export const Auto = meta.story({
  args: { mode: 'auto' },
  play: async ({ args }) => {
    await waitFor(() => expect(args.onFlower).toHaveBeenCalled(), { timeout: 4000 })
  },
})
