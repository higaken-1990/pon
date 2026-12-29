import type { ReactNode } from 'react'
import { InkFrame } from './Ink'

const classNames = {
  main: 'ink-button main',
  choice: 'ink-button',
  small: 'ink-button small',
  link: 'link-button',
}

type Props = {
  /** main: その画面でいちばん押してほしいもの（1つだけ）／ choice: 答えの候補 ／ small: 脇の用事 ／ link: 線だけの用事 */
  tone: keyof typeof classNames
  onPress: () => void
  disabled?: boolean
  /** 絵だけのボタンの名前 */
  label?: string
  pressed?: boolean
  children: ReactNode
}

/** 押す所は、どれも子どもの赤ペン。脇の用事だけ、えんぴつ */
export const InkButton = ({ tone, onPress, disabled, label, pressed, children }: Props) => (
  <button
    type="button"
    className={classNames[tone]}
    disabled={disabled}
    aria-label={label}
    aria-pressed={pressed}
    onClick={onPress}
  >
    {tone !== 'link' && <InkFrame tone={tone === 'main' ? 'filled' : tone === 'choice' ? 'pen' : 'pencil'} />}
    <span data-measure="inside">{children}</span>
  </button>
)
