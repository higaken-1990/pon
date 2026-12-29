import preview from '../../.storybook/preview'
import { Rain } from './Rain'

const meta = preview.meta({ component: Rain, args: { thing: 'たこやき' } })

/** 数をまちがえて、品物が降ってくる */
export const Falling = meta.story({})
