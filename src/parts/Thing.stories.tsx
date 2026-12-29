import preview from '../../.storybook/preview'
import { Thing } from './Thing'

const meta = preview.meta({ component: Thing, args: { name: 'たこやき', width: 64, height: 64 } })

export const Takoyaki = meta.story({})
