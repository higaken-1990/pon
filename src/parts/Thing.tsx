// 品物とおやつの絵。前の版（old/index.html）の THINGS、FISH、SUIT を機械で変換したもの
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

export const Fish = () => (
  <svg viewBox="0 0 64 64" fill="none">
    <path
      d="M44 32l15-13v26zM5 32q9-17 24-17t20 17q-5 17-20 17T5 32z"
      fill="#8bd6ff"
      stroke="#1f2328"
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <circle cx="18" cy="28" r="3" fill="#1f2328" />
    <path d="M30 24q5 8 0 16" stroke="#1f2328" strokeWidth="3" strokeLinecap="round" />
  </svg>
)

export const Costume = () => (
  <svg viewBox="-4 -8 112 90" aria-hidden="true" fill="none" strokeLinejoin="round">
    <path d="M25 24l2-17 15 16zM75 24l-2-17-15 16z" fill="#fff" stroke="#1f2328" strokeWidth="2.75" />
    <path d="M13 80V38L21 23H79L87 38V80Z" fill="#a9e5cf" stroke="#1f2328" strokeWidth="2.75" />
    <circle cx="32" cy="32" r="5" fill="#1f2328" />
    <circle cx="33.6" cy="30" r="1.800" fill="#fff" />
    <circle cx="22" cy="37" r="2.800" fill="#ff9cc7" />
    <circle cx="68" cy="32" r="5" fill="#1f2328" />
    <circle cx="69.6" cy="30" r="1.800" fill="#fff" />
    <circle cx="78" cy="37" r="2.800" fill="#ff9cc7" />
    <path d="M45 32q2.500 4 5 0q2.500 4 5 0" stroke="#1f2328" strokeWidth="2" />
    <path d="M21 73V48L28 41H72L79 48V73L74 77H26Z" fill="#fff" stroke="#1f2328" strokeWidth="2.75" />
    <path d="M80 24L86 12" fill="none" stroke="#1f2328" strokeWidth="2.75" />
    <path d="M86 12L74 9L73 -3L84 0ZM86 12L89 -3L101 -5L98 7Z" fill="#53be70" stroke="#1f2328" strokeWidth="2.75" />
    <path d="M88 60L97 66V84H82V68z" fill="#ffe680" stroke="#1f2328" strokeWidth="2" />
    <circle cx="89" cy="67" r="1.800" fill="#1f2328" />
    <path d="M86 74h7M86 79h7" stroke="#1f2328" strokeWidth="2" />
  </svg>
)
