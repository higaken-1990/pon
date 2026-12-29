// 問題に添える図。前の版（old/index.html）の FIG と同じ絵。大きさは CSS で決める
import { Fragment } from 'react'
import type { Figure as FigureData } from '../lessons/types'
import { Thing, type ThingName } from './Thing'

type Of<Type extends FigureData['type']> = Extract<FigureData, { type: Type }>

const INK = '#1f2328'
const times = (count: number) => Array.from({ length: count }, (_, i) => i)

const Clock = ({ hour, minute }: Of<'clock'>) => {
  const at = (degree: number, r: number) => ({
    x: 60 + r * Math.sin((degree * Math.PI) / 180),
    y: 60 - r * Math.cos((degree * Math.PI) / 180),
  })
  const to = (degree: number, r: number) => `${at(degree, r).x} ${at(degree, r).y}`
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      stroke={INK}
      strokeLinecap="round"
      role="img"
      aria-label={`${hour}時${minute}分の とけい`}
    >
      <circle cx="60" cy="60" r="56" fill="#fff" strokeWidth="4" />
      {times(60).map((i) => (
        <path key={i} d={`M${to(i * 6, 53)}L${to(i * 6, i % 5 ? 51 : 47)}`} strokeWidth={i % 5 ? 1 : 2.5} />
      ))}
      {times(12).map((i) => {
        const { x, y } = at(i * 30 + 30, 38)
        return (
          <text key={i} x={x} y={y + 4.5} fontSize="13" fontWeight="900" textAnchor="middle" fill={INK} stroke="none">
            {i + 1}
          </text>
        )
      })}
      <path d={`M60 60L${to(hour * 30 + minute / 2, 24)}`} strokeWidth="6" />
      <path d={`M60 60L${to(minute * 6, 45)}`} stroke="#ff5c8a" strokeWidth="4" />
      <circle cx="60" cy="60" r="3.5" fill={INK} />
    </svg>
  )
}

const Graph = ({ unit, values, thing }: Of<'graph'> & { thing: ThingName }) => (
  <svg viewBox="0 0 200 128" fill="none" stroke={INK} role="img" aria-label="ぼうグラフ">
    {times(11).map((i) => (
      <Fragment key={i}>
        <path d={`M34 ${108 - i * 10}H190`} strokeWidth={i % 5 ? 0.8 : 2} opacity={i % 5 ? 0.45 : 1} />
        {i % 5 === 0 && (
          <text x="29" y={112 - i * 10} fontSize="12" fontWeight="700" textAnchor="end" fill={INK} stroke="none">
            {i * unit}
          </text>
        )}
      </Fragment>
    ))}
    <path d="M34 8V108" strokeWidth="2" />
    {values.map((value, i) => (
      <Fragment key={i}>
        <rect
          x={50 + i * 48}
          y={108 - value * 10}
          width="26"
          height={value * 10}
          fill={['#ff9cc7', '#8bd6ff', '#ffe680'][i]}
          strokeWidth="2"
        />
        {i ? (
          <circle cx={63 + i * 48} cy="118" r="5" fill="#d5d2c8" stroke="none" />
        ) : (
          <Thing name={thing} x={54} y={110} width={18} height={18} />
        )}
      </Fragment>
    ))}
  </svg>
)

const Cake = ({ first, second, pieces }: Of<'cake'>) => {
  const width = 240 / pieces
  return (
    <svg viewBox="0 0 248 52" stroke={INK} strokeWidth="2.5" role="img" aria-label={`${pieces}つに わけた カステラ`}>
      {times(pieces).map((i) => (
        <rect
          key={i}
          x={4 + i * width}
          y="4"
          width={width}
          height="44"
          fill={i < first ? '#ff9cc7' : i < first + second ? '#ffd84d' : '#fff'}
        />
      ))}
    </svg>
  )
}

const Balls = ({ radius, count }: Of<'balls'>) => (
  <svg
    viewBox={`0 0 ${count * 50 + 8} 62`}
    fill="none"
    stroke={INK}
    strokeWidth="2.5"
    role="img"
    aria-label="はこに ならんだ まる"
  >
    {times(count).map((i) => (
      <circle key={i} cx={29 + i * 50} cy="29" r="25" fill="#ffe680" />
    ))}
    <rect x="4" y="4" width={count * 50} height="50" />
    <path d="M29 29H54" stroke="#e5484d" strokeWidth="3.5" />
    <circle cx="29" cy="29" r="2.5" fill={INK} />
    <text x="41" y="24" fontSize="11" fontWeight="900" textAnchor="middle" fill="#e5484d" stroke="none">
      {`${radius}cm`}
    </text>
  </svg>
)

const Triangle = ({ side, base }: Of<'triangle'>) => {
  const tall = Math.sqrt(side * side - (base * base) / 4)
  const scale = 82 / Math.max(tall, base)
  const x = 70
  const half = (base * scale) / 2
  const bottom = 8 + tall * scale
  const middle = 8 + (tall * scale) / 2
  const length = (left: number, top: number, cm: number) => (
    <text x={left} y={top} fontSize="13" fontWeight="900" textAnchor="middle" fill={INK} stroke="none">
      {`${cm}cm`}
    </text>
  )
  return (
    <svg
      viewBox={`0 0 140 ${bottom + 20}`}
      stroke={INK}
      strokeWidth="2.500"
      strokeLinejoin="round"
      role="img"
      aria-label="二等辺三角形"
    >
      <path d={`M${x} 8L${x + half} ${bottom}H${x - half}z`} fill="#ffe680" />
      <path d={`M${x - half / 2 - 5} ${middle - 3}l10 6M${x + half / 2 + 5} ${middle - 3}l-10 6`} stroke="#e5484d" />
      {length(x - half / 2 - 22, middle + 4, side)}
      {length(x, bottom + 16, base)}
    </svg>
  )
}

/** 品物を横に並べる。5こごとに少し空ける。compare なら2段目に色をしく */
const Dots = ({ groups, compare, thing }: Of<'dots'> & { thing: ThingName }) => {
  const left = (i: number) => i * 22 + (i > 4 ? 6 : 0)
  return (
    <svg
      viewBox={`0 0 ${Math.max(236, Math.max(...groups) * 22 + 8)} ${groups.length * 26}`}
      role="img"
      aria-label={`${groups.join('こと ')}こ`}
    >
      {groups.map((count, row) =>
        times(count).map((i) => (
          <Fragment key={`${row}-${i}`}>
            {compare && row > 0 && (
              <rect x={left(i) + 1} y={row * 26 + 1} width="22" height="24" rx="6" fill="#ffe680" />
            )}
            <Thing name={thing} x={left(i) + 2} y={row * 26 + 3} width={20} height={20} />
          </Fragment>
        )),
      )}
    </svg>
  )
}

/** 10こ入りの はこと、ばらの まる */
const Tens = ({ tens, ones, added }: Of<'tens'>) => {
  const width = tens * 20 + 8
  const loose = (count: number, left: number, fill: string) =>
    times(count).map((i) => (
      <circle key={`${left}-${i}`} cx={left + Math.floor(i / 5) * 13} cy={7 + (i % 5) * 12} r="5" fill={fill} />
    ))
  return (
    <svg
      viewBox={`0 0 ${width + 68} 62`}
      stroke={INK}
      strokeWidth="1.8"
      role="img"
      aria-label={`10の はこが ${tens}つと ばら`}
    >
      {times(tens).map((i) => (
        <Fragment key={i}>
          <rect x={1 + i * 20} y="1" width="16" height="60" rx="3" fill="#8bd6ff" />
          <path d={`M${9 + i * 20} 1v60${[13, 25, 37, 49].map((h) => `M${1 + i * 20} ${h}h16`).join('')}`} />
        </Fragment>
      ))}
      {loose(ones, width + 4, '#ffe680')}
      {loose(added, width + 38, '#ff9cc7')}
    </svg>
  )
}

const Queue = ({ people }: Of<'queue'>) => (
  <svg viewBox={`0 0 ${people * 26 + 52} 40`} stroke={INK} strokeWidth="2" role="img" aria-label={`${people}人の れつ`}>
    <text x="2" y="26" fontSize="13" fontWeight="900" fill={INK} stroke="none">
      まえ
    </text>
    {times(people).map((i) => (
      <g key={i} transform={`translate(${46 + i * 26} 0)`}>
        <path d="M0 38q0-14 9-14t9 14z" fill={['#8bd6ff', '#ffe680', '#ff9cc7'][i % 3]} />
        <circle cx="9" cy="14" r="8.500" fill="#fff" />
        <path d="M5 13v2M10 13v2" strokeLinecap="round" />
      </g>
    ))}
  </svg>
)

const Ruler = ({ start, end }: Of<'ruler'>) => (
  <svg viewBox="0 0 252 58" fill="none" stroke={INK} strokeWidth="2" role="img" aria-label="ますの 上に おいた ぼう">
    <rect x={16 + start * 22} y="4" width={(end - start) * 22} height="13" rx="4" fill="#ff9cc7" />
    {times(11).map((i) => (
      <Fragment key={i}>
        <path d={`M${16 + i * 22} 21v20`} />
        <text x={16 + i * 22} y="54" fontSize="12" fontWeight="700" textAnchor="middle" fill={INK} stroke="none">
          {i}
        </text>
      </Fragment>
    ))}
    <path d="M16 21h220M16 41h220" />
  </svg>
)

/** 文章は、1文ずつ区切る */
const Passage = ({ text }: Of<'passage'>) => (
  <p className="passage">
    {text.match(/[^。？！]+[。？！]*」?/g)?.map((sentence, i) => (
      <span key={i}>{sentence}</span>
    ))}
  </p>
)

export const Figure = ({ figure, thing }: { figure: FigureData; thing: ThingName }) => {
  switch (figure.type) {
    case 'clock':
      return <Clock {...figure} />
    case 'graph':
      return <Graph {...figure} thing={thing} />
    case 'cake':
      return <Cake {...figure} />
    case 'balls':
      return <Balls {...figure} />
    case 'triangle':
      return <Triangle {...figure} />
    case 'dots':
      return <Dots {...figure} thing={thing} />
    case 'tens':
      return <Tens {...figure} />
    case 'queue':
      return <Queue {...figure} />
    case 'ruler':
      return <Ruler {...figure} />
    case 'passage':
      return <Passage {...figure} />
  }
}
