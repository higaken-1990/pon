import preview from '../../.storybook/preview'
import { RichText } from './RichText'

const meta = preview.meta({
  component: RichText,
  args: {
    text: ['ぜんぶで ', { type: 'fraction', top: 6, bottom: 9 }, ' と ‹blue› ', { type: 'shape', shape: 'stars' }],
  },
})

export const Mixed = meta.story({})
