import { expect, fn } from 'storybook/test'
import preview from '../../.storybook/preview'
import { PressButton } from './PressButton'

const meta = preview.meta({ component: PressButton, args: { tone: 'main', onPress: fn(), children: 'つぎへ' } })

export const Main = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: 'つぎへ' })
    await userEvent.click(button)
    await expect(args.onPress).toHaveBeenCalledOnce()
    await expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(48)
  },
})

export const Plain = meta.story({ args: { tone: 'plain', children: 'もどる' } })
