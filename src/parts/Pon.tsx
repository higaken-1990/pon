// ポンの絵。体の組み立ては前の版（old/index.html）の PON と同じ
import { Fragment } from 'react'
import { isPicture, PICTURE_BOX, PICTURE_VIEW, pictureUrl, type PictureForm } from './pictures'
import { EGG_ART, FORM_ART, type PonForm } from './ponArt'
import { Thing, type ThingName } from './Thing'

export type { PonForm }
export type PonPose = 'stand' | 'think' | 'trip' | 'shock' | 'dance' | 'grow' | 'no'

type Props = {
  form: PonForm | PictureForm | 'egg'
  pose: PonPose
  holding: ThingName | null
  /** 親玉がちぢんだ大きさ。1 がいちばん大きい */
  size?: number
}

const SMILE = 'M44 63q6 6 12 0'
const OPEN = 'M46 65q4-6 8 0q-4 6-8 0'
const MOUTH: Readonly<Record<PonPose, string>> = {
  stand: SMILE,
  think: 'M46 65h8',
  trip: OPEN,
  shock: OPEN,
  dance: SMILE,
  grow: SMILE,
  no: SMILE,
}

const INK = '#1f2328'
const LINE = { stroke: INK, strokeWidth: '2.75' }

const Patch = ({ d, fill, width = 2.75 }: { d: string; fill: string; width?: number }) => (
  <path d={d} fill={fill} stroke={INK} strokeWidth={width} />
)

const Face = ({ pose }: { pose: PonPose }) => (
  <>
    <circle cx="30" cy="62" r="4.5" fill="#ff9cc7" />
    <circle cx="70" cy="62" r="4.5" fill="#ff9cc7" />
    <g fill={INK}>
      <ellipse cx="40" cy="54" rx="4.2" ry="5.6" />
      <ellipse cx="60" cy="54" rx="4.2" ry="5.6" />
    </g>
    <path d={MOUTH[pose]} stroke={INK} strokeWidth="3" />
  </>
)

/** かぶり物。耳の色は犬のかぶり物だけ使う */
const Hood = ({ kind, colors: [body, ear] }: { kind: 1 | 2 | 3 | 4; colors: readonly [string, string, string] }) => (
  <>
    <Patch d="M25 24l2-17 15 16zM75 24l-2-17-15 16z" fill="#fff" />
    <Patch d="M13 80V38L21 23H79L87 38V80Z" fill={body} />
    {kind === 1 && <Patch d="M15 32L3 38L-2 62L7 71L18 58ZM85 32L97 38L102 62L93 71L82 58Z" fill={ear} />}
    {kind === 4 ? (
      <>
        {[32, 68].map((x) => (
          <Fragment key={x}>
            <circle cx={x} cy="32" r="5" fill={INK} />
            <circle cx={x + 1.6} cy="30" r="1.800" fill="#fff" />
            <circle cx={x < 50 ? 22 : 78} cy="37" r="2.800" fill="#ff9cc7" />
          </Fragment>
        ))}
        <path d="M45 32q2.500 4 5 0q2.500 4 5 0" stroke={INK} strokeWidth="2" />
      </>
    ) : (
      <>
        {kind === 3 ? (
          <path d="M17 47h4M15 53h5M80 53h5M79 47h4" stroke={INK} strokeWidth="2" />
        ) : (
          <Patch d="M45 28h10l-2 6h-6z" fill={INK} />
        )}
        <circle cx={kind === 3 ? 28 : 34} cy="31" r="3.400" fill={INK} />
        {kind === 1 ? (
          <path d="M63 28l6 6M69 28l-6 6" {...LINE} />
        ) : (
          <circle cx={kind === 3 ? 72 : 66} cy="31" r="3.400" fill={INK} />
        )}
      </>
    )}
    <Patch d="M21 73V48L28 41H72L79 48V73L74 77H26Z" fill="#fff" />
    {kind === 3 && <Patch d="M28 41l5 7 6-7 6 7 5-7 5 7 6-7 6 7 5-7z" fill="#fff" width={2} />}
  </>
)

/** .tail は取れるしっぽ、.nyan は中から出るネコのしっぽ */
const Tail = ({ d, nyan, fill }: { d: string; nyan: string; fill: string }) => (
  <>
    <g className="nyan">
      <Patch d={nyan} fill="#fff" />
    </g>
    <g className="tail">
      <Patch d={d} fill={fill} />
    </g>
  </>
)

const Leg = ({ area, outline, fill }: { area: string; outline: string; fill: string }) => (
  <g className="leg">
    <path d={area} fill={fill} />
    <Patch d={outline} fill="none" />
  </g>
)

const Body = ({ form, pose, holding }: Omit<Props, 'form'> & { form: PonForm }) => {
  const art = FORM_ART[form]
  const [main, sub, belly] = art.colors
  const scale = art.level ? 0.86 : 0.74
  // 荷物は、いま届ける品物。四足は頭にのせ、二足は両手で持つ
  const hold = (x: number, y: number) =>
    holding && (
      <g>
        <Thing name={holding} x={x} y={y} width={30} height={30} />
      </g>
    )
  const head = (
    <>
      {art.hood ? (
        <Hood kind={art.hood} colors={art.colors} />
      ) : (
        <Patch d="M20 76V44l4-20 14 11h24l14-11 4 20v32Z" fill="#fff" />
      )}
      <Face pose={pose} />
      {art.over}
    </>
  )

  const standing = (
    <>
      {art.cape && <path d="M48 60L20 100l13 6 13-5 13 6 13-6 13 6 13-6 13 5 13-6L96 60z" fill={art.cape} {...LINE} />}
      <g transform="translate(22 -16)">{art.back}</g>
      <Tail
        d="M91.5 99.5L114.0 101.0L125.1 86.6L118.9 81.4L110.0 91.0L92.5 88.5Z"
        nyan="M94.0 96.5L125.5 96.2L131.0 72.7L122.3 54.9L117.7 57.1L125.0 73.3L120.5 89.8L94.0 89.5Z"
        fill={sub}
      />
      {!art.hood && <Patch d="M40 58L26 64L22 84L31 91L42 78ZM104 58L118 64L122 84L113 91L102 78Z" fill={sub} />}
      {!holding && (
        <Patch
          d="M51.3 69.2L31.8 80.1L25.0 94.7L35.0 99.3L40.2 87.9L56.7 78.8ZM91.1 77.4L113.9 72.8L123.0 52.2L113.0 47.8L106.1 63.2L88.9 66.6Z"
          fill={main}
        />
      )}
      <Patch d="M50 62H94L98 92V99H46V92Z" fill={main} />
      <path d="M60 64H84V84L78 90H66L60 84z" fill={belly} />
      <path d="M72 66V88" {...LINE} />
      <g>
        <Leg area="M47 90H64V110H43V97L46 92Z" outline="M64 99V110H43V97L46 92" fill={main} />
        <Leg area="M97 90H80V110H101V97L98 92Z" outline="M80 99V110H101V97L98 92" fill={main} />
      </g>
      {art.front}
      <Patch d="M36 56H108L100 70H44Z" fill={main} />
      <g transform="translate(22 -16)">
        <g>{head}</g>
      </g>
      {hold(57, 66)}
      {holding && (
        <Patch
          d="M45.3 70.3L39.6 86.0L58.3 92.7L61.7 83.3L52.4 80.0L54.7 73.7ZM89.3 73.7L91.6 80.0L82.3 83.3L85.7 92.7L104.4 86.0L98.7 70.3Z"
          fill={main}
        />
      )}
    </>
  )

  const crawling = (
    <>
      <g transform="translate(130 0) scale(-1 1)">
        <Tail
          d="M102.3 80.0L115.2 80.8L120.8 93.6L129.2 90.4L122.8 71.2L103.7 68.0Z"
          nyan="M100.8 74.1L115.5 54.6L109.2 36.6L117.9 25.6L114.1 22.4L102.8 35.4L108.5 53.4L95.2 69.9Z"
          fill={sub}
        />
        <g>
          <Leg area="M58 86h9v20h-9z" outline="M58 86h9v20h-9z" fill={sub} />
          <Leg area="M73 86h9v20h-9z" outline="M73 86h9v20h-9z" fill={sub} />
        </g>
        <Patch d="M34 62H100L108 70V92H34Z" fill={main} />
        <path d="M56 91V86L62 82H80L86 86V91z" fill={belly} />
        {art.front}
        <path d="M99 72v14" stroke={INK} strokeWidth="2" strokeDasharray="3 4" />
        <g>
          <Leg area="M34 82H52V108H29V102L34 98Z" outline="M52 92V108H29V102L34 98V82" fill={main} />
          <Leg area="M108 80V108H85V102L90 98V82Z" outline="M108 80V108H85V102L90 98V92" fill={main} />
        </g>
      </g>
      <g transform="translate(34 -10)">
        {art.back}
        <g>{head}</g>
        {hold(35, art.hood === 2 ? -10 : -7)}
      </g>
    </>
  )

  return (
    <svg viewBox="0 0 120 112" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g transform={`translate(${art.up ? 60 - 72 * scale : 60 - 65 * scale} ${109 - 110 * scale}) scale(${scale})`}>
        {art.up ? standing : crawling}
      </g>
    </svg>
  )
}

/** 絵が1枚のポン。荷物は、足元に置く。足は地面に付けたまま大きさを変える */
const Picture = ({ form, pose, holding, size = 1 }: Omit<Props, 'form'> & { form: PictureForm }) => {
  const { x, y, width, height } = PICTURE_BOX
  const small = {
    x: x + (width * (1 - size)) / 2,
    y: y + height * (1 - size),
    width: width * size,
    height: height * size,
  }
  // やらかした絵が別にあるポンは、それに替わる
  const url = (pose === 'trip' && pictureUrl(`${form}-oops`)) || pictureUrl(form)
  return (
    <svg viewBox={PICTURE_VIEW} aria-hidden="true">
      <image {...small} href={url} />
      {holding && <Thing name={holding} x={222} y={164} width={82} height={82} />}
    </svg>
  )
}

export const Pon = ({ form, pose, holding, size = 1 }: Props) => {
  if (!isPicture(form))
    return (
      <div className="pon" data-pose={pose}>
        {form === 'egg' ? EGG_ART : <Body form={form} pose={pose} holding={holding} />}
      </div>
    )
  const oops = pose === 'trip' && pictureUrl(`${form}-oops`)
  return (
    <div className="pon picture" data-pose={oops ? 'oops' : pose}>
      <Picture form={form} pose={pose} holding={holding} size={size} />
    </div>
  )
}
