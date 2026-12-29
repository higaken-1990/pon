import type { ReactNode } from 'react'

/** ノートに貼ったプリント。問題文と図を載せる */
export const Slip = ({ children }: { children: ReactNode }) => (
  <div className="slip">
    <i className="tape" />
    <i className="tape other" />
    {children}
  </div>
)
