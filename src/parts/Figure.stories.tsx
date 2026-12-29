import preview from '../../.storybook/preview'
import { Figure } from './Figure'

const meta = preview.meta({
  component: Figure,
  args: { figure: { type: 'clock', hour: 3, minute: 25 }, thing: 'ドーナツ' },
})

export const Clock = meta.story({})

export const Dots = meta.story({ args: { figure: { type: 'dots', groups: [8, 5], compare: true } } })
