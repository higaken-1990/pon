import preview from '../../.storybook/preview'
import { Pon } from './Pon'

const meta = preview.meta({ component: Pon, args: { form: 'chibi', pose: 'stand', holding: 'ドーナツ' } })

export const Baby = meta.story({})

export const Standing = meta.story({ args: { form: 'maho', pose: 'think', holding: null } })
