// 姿ごとの絵。前の版（old/index.html）の FORM と EGG を機械で変換したもの。絵の数字は手で直さない
import type { ReactNode } from 'react'

export type PonForm =
  | 'chibi'
  | 'megane'
  | 'hachi'
  | 'hoppe'
  | 'hakase'
  | 'tencho'
  | 'ninja'
  | 'kaizoku'
  | 'idol'
  | 'yude'
  | 'maho'
  | 'osama'
  | 'lion'
  | 'kraken'
  | 'niji'
  | 'taiyo'
  | 'yurukawa'
  | 'dekakawa'
  | 'uchu'

type FormArt = {
  level: 0 | 1 | 2 | 3
  /** 体、耳としっぽ、おなか の色 */
  colors: readonly [string, string, string]
  /** 二足で立つ */
  up?: true
  /** かぶり物。1 犬、2 ライオン、3 サメ、4 ゆるかわ */
  hood?: 1 | 2 | 3 | 4
  /** マントの色 */
  cape?: string
  /** 頭の後ろ */
  back?: ReactNode
  /** 顔の上 */
  over?: ReactNode
  /** 体の上 */
  front?: ReactNode
}

export const FORM_ART: Readonly<Record<PonForm, FormArt>> = {
  chibi: {
    level: 0,
    colors: ['#c98f58', '#8f5f36', '#f7e3c4'],
    hood: 1,
    front: (
      <>
        <path d="M80 64h13v11H80z" fill="#8bd6ff" stroke="#1f2328" strokeWidth="2" />
      </>
    ),
  },
  megane: {
    level: 1,
    colors: ['#8fb3d9', '#5277a6', '#eaf4ff'],
    hood: 1,
    over: (
      <>
        <path d="M49 53h2M31 53l-9-3M69 53l9-3" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="40" cy="54" r="9" fill="#8bd6ff55" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="60" cy="54" r="9" fill="#8bd6ff55" stroke="#1f2328" strokeWidth="2.75" />
      </>
    ),
  },
  hachi: {
    level: 1,
    colors: ['#f2c14e', '#c98a1d', '#fff4cf'],
    up: true,
    over: (
      <>
        <path d="M78 40l15-9-3 10 6 7-18-3" fill="#e5484d" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M20 37q30 9 60 0v8q-30 9-60 0z" fill="#e5484d" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M33 47l9 3M67 47l-9 3" stroke="#1f2328" strokeWidth="2.75" />
      </>
    ),
  },
  hoppe: {
    level: 1,
    colors: ['#f7a8c4', '#d9698f', '#ffe9f1'],
    hood: 1,
    over: (
      <>
        <circle cx="23" cy="64" r="10" fill="#ff9cc7" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="77" cy="64" r="10" fill="#ff9cc7" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M47 68h7v5q-3.500 5-7 0z" fill="#ff5c8a" stroke="#1f2328" strokeWidth="2.75" />
      </>
    ),
  },
  hakase: {
    level: 2,
    colors: ['#f4f7fb', '#aebdce', '#8bd6ff'],
    up: true,
    over: (
      <>
        <path d="M49 53h2M31 53l-9-3M69 53l9-3" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="40" cy="54" r="9" fill="#8bd6ff55" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="60" cy="54" r="9" fill="#8bd6ff55" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M22 59l-13-3M22 65l-13 3M78 59l13-3M78 65l13 3" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M30 28v10q20 8 40 0V28" fill="#2f63e1" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M50 10l38 15-38 15L12 25z" fill="#2f63e1" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M50 25l32 4v14" stroke="#ffd84d" strokeWidth="4" />
      </>
    ),
    front: (
      <>
        <path d="M60 62l12 14 12-14" fill="none" stroke="#1f2328" strokeWidth="2.75" />
      </>
    ),
  },
  tencho: {
    level: 2,
    colors: ['#c98f58', '#8f5f36', '#f7e3c4'],
    up: true,
    over: (
      <>
        <path d="M49 53h2M31 53l-9-3M69 53l9-3" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="40" cy="54" r="9" fill="#8bd6ff55" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="60" cy="54" r="9" fill="#8bd6ff55" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M50 63q-6-5-13 2q7 4 13 0q6 4 13 0q-7-7-13-2z" fill="#1f2328" />
        <path d="M20 70q30 9 60 0v7q-30 9-60 0z" fill="#53be70" stroke="#1f2328" strokeWidth="2.75" />
      </>
    ),
    front: (
      <>
        <path d="M56 62h32v28H56z" fill="#53be70" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M64 76h16v9H64z" fill="#a8e6ba" stroke="#1f2328" strokeWidth="2" />
      </>
    ),
  },
  ninja: {
    level: 2,
    colors: ['#4b5a86', '#323d60', '#4b5a86'],
    up: true,
    hood: 1,
    back: (
      <>
        <path d="M14 86L88 22M80 20l10 10" stroke="#1f2328" strokeWidth="7" />
        <path d="M14 86L78 31" stroke="#c9d3df" strokeWidth="2.500" />
      </>
    ),
    over: (
      <>
        <path d="M21 34q29 8 58 0v7q-29 8-58 0z" fill="#e5484d" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M40 35h20v9H40z" fill="#dfe5ec" stroke="#1f2328" strokeWidth="2.75" />
      </>
    ),
    front: (
      <>
        <path d="M47 82h50v8H47z" fill="#e5484d" stroke="#1f2328" strokeWidth="2.75" />
      </>
    ),
  },
  kaizoku: {
    level: 2,
    colors: ['#fff', '#e5484d', '#fff'],
    up: true,
    over: (
      <>
        <path d="M27 42l46 18" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="60" cy="54" r="8.500" fill="#1f2328" />
        <path d="M9 34Q18 4 50 5t41 29q-41-14-82 0z" fill="#3a3f4b" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="50" cy="16" r="5.500" fill="#fff" />
        <path d="M43 26l14-5M43 21l14 5" stroke="#fff" strokeWidth="3" />
      </>
    ),
    front: (
      <>
        <path d="M50 68h44l1 7H49zM48 82h48l1 7H47z" fill="#e5484d" stroke="#1f2328" strokeWidth="2" />
      </>
    ),
  },
  idol: {
    level: 2,
    colors: ['#ffd3e4', '#ff8fb8', '#fff'],
    up: true,
    over: (
      <>
        <path
          d="M20 70q5 5 10 0 5 5 10 0 5 5 10 0 5 5 10 0 5 5 10 0 5 5 10 0l6 13q-36 11-72 0z"
          fill="#ff9cc7"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
        <path d="M74 27l-15-9v17zM74 27l16-9v17z" fill="#ff5c8a" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="74" cy="27" r="4.500" fill="#ff5c8a" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M42 50v4M40 52h4M62 50v4M60 52h4" stroke="#fff" strokeWidth="2" />
        <path
          d="M23.0 56.0L24.6 59.8L28.7 60.1L25.6 62.8L26.5 66.9L23.0 64.7L19.5 66.9L20.4 62.8L17.3 60.1L21.4 59.8Z"
          fill="#ffd84d"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
        <path
          d="M77.0 56.0L78.6 59.8L82.7 60.1L79.6 62.8L80.5 66.9L77.0 64.7L73.5 66.9L74.4 62.8L71.3 60.1L75.4 59.8Z"
          fill="#ffd84d"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
      </>
    ),
    front: (
      <>
        <path
          d="M50 78L36 97l9 5 9-5 9 5 9-5 9 5 9-5 9 5 9-5L94 78z"
          fill="#ff9cc7"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
      </>
    ),
  },
  yude: {
    level: 2,
    colors: ['#ff9a80', '#d9604a', '#ffe3da'],
    hood: 1,
    back: (
      <>
        <path d="M20 14q-6-6 0-12t0-12M80 14q-6-6 0-12t0-12" stroke="#c5c9d0" strokeWidth="4" />
      </>
    ),
    over: (
      <>
        <path d="M30 25q20-7 40 0v13q-20 6-40 0z" fill="#fff" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M38 24v14M62 24v14" stroke="#4cc3ff" strokeWidth="4" />
        <path d="M72 45q5 7 0 9-5-2 0-9z" fill="#8bd6ff" stroke="#1f2328" strokeWidth="1.500" />
      </>
    ),
  },
  maho: {
    level: 3,
    colors: ['#b9a2f2', '#7a5bd0', '#efe8ff'],
    up: true,
    cape: '#8b6be0',
    back: (
      <>
        <path d="M99 124L95 66" stroke="#1f2328" strokeWidth="7" />
        <path d="M99 124L95 66" stroke="#e8a552" strokeWidth="2.500" />
        <path
          d="M95.0 45.0L97.9 52.0L105.5 52.6L99.7 57.5L101.5 64.9L95.0 61.0L88.5 64.9L90.3 57.5L84.5 52.6L92.1 52.0Z"
          fill="#ffd84d"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
      </>
    ),
    over: (
      <>
        <path d="M49 53h2M31 53l-9-3M69 53l9-3" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="40" cy="54" r="9" fill="#8bd6ff55" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="60" cy="54" r="9" fill="#8bd6ff55" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M22 59l-13-3M22 65l-13 3M78 59l13-3M78 65l13 3" stroke="#1f2328" strokeWidth="2.75" />
        <path
          d="M24 36Q44 22 48-6q14-9 24 4-12 0-10 8 3 20 14 30-26 9-52 0z"
          fill="#8b6be0"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
        <path d="M12 36q38-13 76 0-38 14-76 0z" fill="#8b6be0" stroke="#1f2328" strokeWidth="2.75" />
        <path
          d="M50.0 14.0L51.6 17.8L55.7 18.1L52.6 20.8L53.5 24.9L50.0 22.7L46.5 24.9L47.4 20.8L44.3 18.1L48.4 17.8Z"
          fill="#ffd84d"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
      </>
    ),
  },
  osama: {
    level: 3,
    colors: ['#c98f58', '#8f5f36', '#fff'],
    up: true,
    cape: '#e5484d',
    over: (
      <>
        <path d="M49 53h2M31 53l-9-3M69 53l9-3" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="40" cy="54" r="9" fill="#8bd6ff55" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="60" cy="54" r="9" fill="#8bd6ff55" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M50 63q-6-5-13 2q7 4 13 0q6 4 13 0q-7-7-13-2z" fill="#1f2328" />
        <path
          d="M27 37L22 9l15 12L50 3l13 18L78 9l-5 28q-23 7-46 0z"
          fill="#ffd84d"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
        <circle cx="50" cy="29" r="4" fill="#e5484d" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="36" cy="30" r="2.500" fill="#2f63e1" />
        <circle cx="64" cy="30" r="2.500" fill="#2f63e1" />
        <path d="M20 71q30 9 60 0v8q-30 9-60 0z" fill="#fff" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M31 76v2M44 78v2M57 78v2M69 76v2" stroke="#1f2328" strokeWidth="2.75" />
      </>
    ),
  },
  lion: {
    level: 3,
    colors: ['#ffc65c', '#d9702b', '#fff1c9'],
    hood: 2,
    back: (
      <>
        <path
          d="M104.0 54.0L89.2 61.8L99.9 74.7L83.3 76.2L88.2 92.2L72.2 87.3L70.7 103.9L57.8 93.2L50.0 108.0L42.2 93.2L29.3 103.9L27.8 87.3L11.8 92.2L16.7 76.2L0.1 74.7L10.8 61.8L-4.0 54.0L10.8 46.2L0.1 33.3L16.7 31.8L11.8 15.8L27.8 20.7L29.3 4.1L42.2 14.8L50.0 0.0L57.8 14.8L70.7 4.1L72.2 20.7L88.2 15.8L83.3 31.8L99.9 33.3L89.2 46.2Z"
          fill="#f28a3c"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
      </>
    ),
    over: (
      <>
        <path d="M22 59l-13-3M22 65l-13 3M78 59l13-3M78 65l13 3" stroke="#1f2328" strokeWidth="2.75" />
      </>
    ),
  },
  kraken: {
    level: 3,
    colors: ['#7fa6c9', '#4f7698', '#fff'],
    hood: 3,
    front: (
      <>
        <path d="M84 62L105 40V66z" fill="#7fa6c9" stroke="#1f2328" strokeWidth="2.75" />
      </>
    ),
  },
  niji: {
    level: 3,
    colors: ['#fff', '#ffb3d1', '#fff6c9'],
    hood: 1,
    back: (
      <>
        <path d="M-8 64a58 58 0 0 1 116 0" stroke="#ff5c8a" strokeWidth="6.500" />
        <path d="M-2 64a52 52 0 0 1 104 0" stroke="#ffd84d" strokeWidth="6.500" />
        <path d="M4 64a46 46 0 0 1 92 0" stroke="#53be70" strokeWidth="6.500" />
        <path d="M10 64a40 40 0 0 1 80 0" stroke="#4cc3ff" strokeWidth="6.500" />
      </>
    ),
    over: (
      <>
        <path
          d="M24.0 57.0L25.6 60.8L29.7 61.1L26.6 63.8L27.5 67.9L24.0 65.7L20.5 67.9L21.4 63.8L18.3 61.1L22.4 60.8Z"
          fill="#ffd84d"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
        <path
          d="M76.0 57.0L77.6 60.8L81.7 61.1L78.6 63.8L79.5 67.9L76.0 65.7L72.5 67.9L73.4 63.8L70.3 61.1L74.4 60.8Z"
          fill="#ffd84d"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
        <path
          d="M50.0 22.0L52.4 27.7L58.6 28.2L53.9 32.3L55.3 38.3L50.0 35.0L44.7 38.3L46.1 32.3L41.4 28.2L47.6 27.7Z"
          fill="#ffd84d"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
      </>
    ),
    front: (
      <>
        <path
          d="M82 74L86 50 106 34 105 46 119 45 111 55 121 61 104 74z"
          fill="#e9f7ff"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
      </>
    ),
  },
  taiyo: {
    level: 3,
    colors: ['#ffb53d', '#ff6b3d', '#fff1c9'],
    up: true,
    back: (
      <>
        <path
          d="M110.0 54.0L90.6 64.9L102.0 84.0L79.7 83.7L80.0 106.0L60.9 94.6L50.0 114.0L39.1 94.6L20.0 106.0L20.3 83.7L-2.0 84.0L9.4 64.9L-10.0 54.0L9.4 43.1L-2.0 24.0L20.3 24.3L20.0 2.0L39.1 13.4L50.0 -6.0L60.9 13.4L80.0 2.0L79.7 24.3L102.0 24.0L90.6 43.1Z"
          fill="#ff6b3d"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
      </>
    ),
    over: (
      <>
        <path d="M22 49h56" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M28 48h20v7q-10 11-20 0zM52 48h20v7q-10 11-20 0z" fill="#1f2328" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M33 52l5-2M57 52l5-2" stroke="#fff" strokeWidth="2.500" />
      </>
    ),
  },
  yurukawa: {
    level: 2,
    colors: ['#a9e5cf', '#5fb894', '#effcf6'],
    hood: 4,
    over: (
      <>
        <path d="M80 24L86 12" fill="none" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M86 12L74 9L73 -3L84 0ZM86 12L89 -3L101 -5L98 7Z" fill="#53be70" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M88 60L97 66V84H82V68z" fill="#ffe680" stroke="#1f2328" strokeWidth="2" />
        <circle cx="89" cy="67" r="1.800" fill="#1f2328" />
        <path d="M86 74h7M86 79h7" stroke="#1f2328" strokeWidth="2" />
      </>
    ),
  },
  dekakawa: {
    level: 3,
    colors: ['#a9e5cf', '#5fb894', '#effcf6'],
    up: true,
    hood: 4,
    back: (
      <>
        <path d="M-10 20L8 100" stroke="#1f2328" strokeWidth="1.600" />
        <circle cx="-10" cy="9" r="11" fill="#8bd6ff" stroke="#1f2328" strokeWidth="2.750" />
        <path d="M-15 6q1-4 5-4" stroke="#fff" strokeWidth="2.500" />
        <path d="M11 23L8 100" stroke="#1f2328" strokeWidth="1.600" />
        <circle cx="11" cy="12" r="11" fill="#ffd84d" stroke="#1f2328" strokeWidth="2.750" />
        <path d="M6 9q1-4 5-4" stroke="#fff" strokeWidth="2.500" />
        <path d="M-3 41L8 100" stroke="#1f2328" strokeWidth="1.600" />
        <circle cx="-3" cy="30" r="11" fill="#ff9cc7" stroke="#1f2328" strokeWidth="2.750" />
        <path d="M-8 27q1-4 5-4" stroke="#fff" strokeWidth="2.500" />
      </>
    ),
    over: (
      <>
        <path d="M80 24L87 13" fill="none" stroke="#1f2328" strokeWidth="2.75" />
        <circle cx="87" cy="3" r="5" transform="rotate(0 87 10)" fill="#ff9cc7" stroke="#1f2328" strokeWidth="2" />
        <circle cx="87" cy="3" r="5" transform="rotate(72 87 10)" fill="#ff9cc7" stroke="#1f2328" strokeWidth="2" />
        <circle cx="87" cy="3" r="5" transform="rotate(144 87 10)" fill="#ff9cc7" stroke="#1f2328" strokeWidth="2" />
        <circle cx="87" cy="3" r="5" transform="rotate(216 87 10)" fill="#ff9cc7" stroke="#1f2328" strokeWidth="2" />
        <circle cx="87" cy="3" r="5" transform="rotate(288 87 10)" fill="#ff9cc7" stroke="#1f2328" strokeWidth="2" />
        <circle cx="87" cy="10" r="4.500" fill="#ffd84d" stroke="#1f2328" strokeWidth="2" />
      </>
    ),
    front: (
      <>
        <path d="M46 62L34 74V92L46 104H98L110 92V74L98 62Z" fill="#a9e5cf" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M58 72H86L94 80V90L86 98H58L50 90V80Z" fill="#effcf6" stroke="#1f2328" strokeWidth="2" />
      </>
    ),
  },
  uchu: {
    level: 3,
    colors: ['#e6d9ff', '#a78be0', '#fff'],
    up: true,
    over: (
      <>
        <path d="M50 35V20" stroke="#1f2328" strokeWidth="2.75" />
        <path
          d="M50.0 6.0L52.1 11.1L57.6 11.5L53.4 15.1L54.7 20.5L50.0 17.6L45.3 20.5L46.6 15.1L42.4 11.5L47.9 11.1Z"
          fill="#ffd84d"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
        <circle cx="50" cy="46" r="46" fill="#8bd6ff33" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M20 27q7-13 19-17" stroke="#fff" strokeWidth="5" />
        <path
          d="M6.0 8.0L7.6 11.8L11.7 12.1L8.6 14.8L9.5 18.9L6.0 16.7L2.5 18.9L3.4 14.8L0.3 12.1L4.4 11.8Z"
          fill="#ff9cc7"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
        <path
          d="M96.0 78.0L97.6 81.8L101.7 82.1L98.6 84.8L99.5 88.9L96.0 86.7L92.5 88.9L93.4 84.8L90.3 82.1L94.4 81.8Z"
          fill="#8bd6ff"
          stroke="#1f2328"
          strokeWidth="2.75"
        />
      </>
    ),
    front: (
      <>
        <path d="M60 70h24v14H60z" fill="#8bd6ff" stroke="#1f2328" strokeWidth="2.75" />
        <path d="M64 77h5M74 77h5" fill="none" stroke="#1f2328" strokeWidth="3" />
      </>
    ),
  },
}

export const EGG_ART = (
  <svg viewBox="0 0 100 112" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path
      d="M50 18c20 0 32 30 32 50S68 102 50 102 18 88 18 68s12-50 32-50z"
      fill="#fff"
      stroke="#1f2328"
      strokeWidth="2.75"
    />
    <path d="M19 62l12-9 13 11 13-11 13 11 11-8" stroke="#1f2328" strokeWidth="2.75" />
    <circle cx="38" cy="80" r="5" fill="#ff9cc7" />
    <circle cx="60" cy="86" r="6" fill="#8bd6ff" />
    <circle cx="54" cy="38" r="5" fill="#ffd84d" />
    <path d="" />
  </svg>
)
