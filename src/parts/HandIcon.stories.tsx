import preview from '../../.storybook/preview'
import { HandIcon } from './HandIcon'

const meta = preview.meta({ component: HandIcon, args: { name: 'leave' } })

export const Leave = meta.story()
export const SoundOn = meta.story({ args: { name: 'soundOn' } })
export const SoundOff = meta.story({ args: { name: 'soundOff' } })
