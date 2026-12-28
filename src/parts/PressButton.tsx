import type { ReactNode } from 'react'

const classNames = { main: 'bg-main', plain: 'bg-paper' }

type Props = {
  /** main は、その画面でいちばん押してほしいもの。1画面に1つだけ */
  tone: 'main' | 'plain'
  onPress: () => void
  children: ReactNode
}

/** 答えや、次へ進む時に押すボタン。高さは指で押しやすい48px以上 */
export function PressButton({ tone, onPress, children }: Props) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-patch px-4 text-body text-ink ${classNames[tone]}`}
      onClick={onPress}
    >
      {children}
    </button>
  )
}
