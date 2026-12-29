import preview from '../../.storybook/preview'
import { Bubble } from './Bubble'

const meta = preview.meta({ component: Bubble, args: { children: 'できた！ こう かんがえたよ。あってる？' } })

export const Says = meta.story({})
