const Wave = ({ scale, result }: { scale: number; result?: string }) => (
  <>
    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" result="wave" />
    <feDisplacementMap in="SourceGraphic" in2="wave" scale={scale} result={result} />
  </>
)

/** えんぴつの粉っぽさ。数字は、濃さの変わり方と、いちばん濃い所 */
const Lead = ({ contrast, darkest }: { contrast: number; darkest: number }) => (
  <>
    <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="9" />
    <feColorMatrix values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${contrast} ${darkest}`} />
    <feComposite in="shaky" operator="in" />
  </>
)

const area = { x: '-10%', y: '-20%', width: '120%', height: '140%' }

/** 手描きのざらつき。grain は線、text は字（読めるように弱く）、shaky はふちのゆれだけ。画面に1つ置く */
export const Grain = () => (
  <svg className="absolute size-0" aria-hidden="true">
    <filter id="grain" {...area}>
      <Wave scale={3.2} result="shaky" />
      <Lead contrast={-3.4} darkest={2.5} />
    </filter>
    <filter id="text" {...area}>
      <Wave scale={2.4} result="shaky" />
      <Lead contrast={-2.6} darkest={2.45} />
    </filter>
    <filter id="shaky" {...area}>
      <Wave scale={2.6} result="shaky" />
    </filter>
  </svg>
)
