// 絵や印が混ざる文。‹ › は英語の声、| は声の切れ目の印なので、画面には出さない
import { Fragment, type ReactNode } from 'react'
import type { Rich, RichPart, ShapeName } from '../lessons/types'

// 前の版（old/index.html）の SHAPE と同じ形
const SHAPE_PATHS: Readonly<Record<ShapeName, string>> = {
  stars: 'M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z',
  squares: 'M7 7h26v26H7z',
  circles: 'M20 5a15 15 0 1 1-.1 0z',
  triangles: 'M20 5l16 29H4z',
  rectangles: 'M3 11h34v18H3z',
  hearts: 'M20 35C4 23 2 16 5 10s12-5 15 2c3-7 12-8 15-2s1 13-15 25z',
}

const spoken = (text: string): ReactNode => {
  const pieces = text.replace(/\|/g, ' ').split(/[‹›]/)
  if (pieces.length === 1) return pieces[0]
  // 奇数番目が ‹ › の中
  return pieces.map((piece, i) =>
    i % 2 ? (
      <span key={i} lang="en">
        {piece}
      </span>
    ) : (
      piece
    ),
  )
}

/** 中身を1つ描く */
export const renderPart = (part: RichPart, key: number | string): ReactNode => {
  if (typeof part === 'string') return <Fragment key={key}>{spoken(part)}</Fragment>
  switch (part.type) {
    case 'fraction':
      return (
        <span key={key} className="fraction" role="img" aria-label={`${part.bottom}ぶんの ${part.top}`}>
          <span>{part.top}</span>
          <span>{part.bottom}</span>
        </span>
      )
    case 'label':
      return (
        <small key={key} className="label">
          {spoken(part.text)}
        </small>
      )
    case 'emoji':
      return (
        <span key={key} className="emoji">
          {part.char}
        </span>
      )
    case 'swatch':
      return <span key={key} className="swatch" data-color={part.color} />
    case 'shape':
      return (
        <svg
          key={key}
          className="shape"
          viewBox="0 0 40 40"
          aria-hidden="true"
          fill="#8bd6ff"
          stroke="#1f2328"
          strokeWidth="2.500"
          strokeLinejoin="round"
        >
          <path d={SHAPE_PATHS[part.shape]} />
        </svg>
      )
    case 'letter':
      return (
        <b key={key} className="letter">
          {part.char}
        </b>
      )
  }
}

export const RichText = ({ text }: { text: Rich }) => (
  <>{typeof text === 'string' ? spoken(text) : text.map(renderPart)}</>
)
