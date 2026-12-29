import type { ReactNode } from 'react'

type Props = {
  /** 左上に付けるふだ。何の紙かを言う */
  label?: string
  children: ReactNode
}

/** ノートに貼ったプリント。問題文と図を載せる */
export const Slip = ({ label, children }: Props) => (
  <div className="slip">
    {label ? <b className="label">{label}</b> : <i className="tape" />}
    <i className="tape other" />
    {children}
  </div>
)
