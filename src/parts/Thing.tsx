// 品物の絵。前の版（old/index.html）の THINGS を機械で変換したもの
import type { ReactNode } from 'react'

export type ThingName = 'ドーナツ' | 'おにぎり' | 'たこやき' | 'アヒルまんじゅう'

const ART: Readonly<Record<ThingName, ReactNode>> = {
  ドーナツ: (
    <>
      <circle cx="32" cy="32" r="27" fill="#ff9cc7" stroke="#1f2328" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="32" cy="32" r="9" fill="#fff" stroke="#1f2328" strokeWidth="4" strokeLinejoin="round" />
      <path
        d="M15 25l6 3M36 12l-2 6M51 30l-5 3M22 50l3-5M44 48l-3-4"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  ),
  おにぎり: (
    <>
      <path
        d="M32 6q7 0 12 9l14 24q6 18-12 18H18Q0 57 6 39l14-24Q25 6 32 6z"
        fill="#fff"
        stroke="#1f2328"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M21 37h22v20H21z" fill="#1f2328" />
    </>
  ),
  たこやき: (
    <>
      <circle cx="32" cy="36" r="24" fill="#e8a552" stroke="#1f2328" strokeWidth="4" strokeLinejoin="round" />
      <path d="M11 30q21-26 42 0q-5 9-11 2-5 10-10 1-6 9-11-1-5 6-10-2z" fill="#8a4a22" />
      <path d="M24 24l6 4M38 22l-3 6" stroke="#53be70" strokeWidth="4" strokeLinecap="round" />
      <path d="M44 20L56 4" stroke="#1f2328" strokeWidth="4" strokeLinejoin="round" />
    </>
  ),
  アヒルまんじゅう: (
    <>
      <path
        d="M8 40q0-26 24-26t24 26q0 16-24 16T8 40z"
        fill="#ffe680"
        stroke="#1f2328"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M25 38h14q3 9-7 9t-7-9z" fill="#ff9a3c" stroke="#1f2328" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="21" cy="31" r="3" fill="#1f2328" />
      <circle cx="43" cy="31" r="3" fill="#1f2328" />
    </>
  ),
}

type Props = {
  name: ThingName
  /** ほかの svg の中に置く時の場所と大きさ */
  x?: number
  y?: number
  width?: number
  height?: number
}

export const Thing = ({ name, ...box }: Props) => (
  <svg {...box} viewBox="0 0 64 64" fill="none">
    {ART[name]}
  </svg>
)
