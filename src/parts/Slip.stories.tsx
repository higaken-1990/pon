import preview from '../../.storybook/preview'
import { Slip } from './Slip'

const meta = preview.meta({ component: Slip, args: { children: 'たこやきが 8こ。5こ もらったよ。ぜんぶで なんこ？' } })

export const Story = meta.story({})

export const Labeled = meta.story({ args: { label: 'もんだい' } })
