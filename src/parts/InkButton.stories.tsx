import { expect, fn } from 'storybook/test'
import preview from '../../.storybook/preview'
import { InkButton } from './InkButton'

const meta = preview.meta({
  component: InkButton,
  args: { tone: 'main', children: 'つぎの ページ', onPress: fn() },
})

export const Main = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'つぎの ページ' }))
    await expect(args.onPress).toHaveBeenCalledOnce()
  },
})

export const Choice = meta.story({ args: { tone: 'choice', children: '10と 4で 14' } })

/** もう選んで、ちがっていた答え */
export const Tried = meta.story({ args: { tone: 'choice', children: '7と 4で 11', disabled: true } })

export const Small = meta.story({ args: { tone: 'small', children: '🔊 もう いちど きく' } })

export const LinkOnly = meta.story({ args: { tone: 'link', children: 'おわる' } })
