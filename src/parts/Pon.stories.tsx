import preview from '../../.storybook/preview'
import { Pon } from './Pon'

const meta = preview.meta({ component: Pon, args: { form: 'sakasa', pose: 'stand', holding: 'ドーナツ' } })

export const Baby = meta.story({})

export const Tripping = meta.story({ args: { form: 'ami', pose: 'trip', holding: null } })

export const Boss = meta.story({ args: { form: 'oyadama', pose: 'think', holding: null, size: 0.6 } })

/** はなまるポンが生まれるたまご */
export const GoldEgg = meta.story({ args: { form: 'gold-egg', pose: 'stand', holding: null } })

/** 前の育ち方のポン。図鑑の「むかしの ポン」で見せる */
export const Before = meta.story({ args: { form: 'maho', pose: 'think', holding: null } })
