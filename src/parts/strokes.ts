// 手で引いた線の形。同じ線でも、引くたびに少しずれる。単位は px

const shake = (amount: number) => (Math.random() - 0.5) * 2 * amount
const at = (...values: readonly number[]) => values.map((value) => value.toFixed(1)).join(' ')

export function lineInk(x1: number, y1: number, x2: number, y2: number, amount = 2) {
  const middle = at((x1 + x2) / 2 + shake(amount * 2), (y1 + y2) / 2 + shake(amount * 1.6))
  return `M${at(x1 + shake(amount), y1 + shake(amount))}Q${middle} ${at(x2 + shake(amount * 2), y2 + shake(amount))}`
}

/** 1画で書いた四角。書き始めを少し通りすぎる */
export function boxInk(w: number, h: number, amount = 3) {
  const c = Math.min(w, h) * 0.22
  const s = () => shake(amount)
  return [
    `M${at(c * 0.6, 2 + s())}`,
    `Q${at(w / 2, s() * 1.4, w - c, 2 + s())}`,
    `Q${at(w + s(), 1, w - 2 + s(), c)}`,
    `Q${at(w - 2 + s() * 1.4, h / 2, w - 2 + s(), h - c)}`,
    `Q${at(w, h + s(), w - c, h - 2 + s())}`,
    `Q${at(w / 2, h - 2 + s() * 1.4, c, h - 2 + s())}`,
    `Q${at(s(), h, 2 + s(), h - c)}`,
    `Q${at(2 + s() * 1.4, h / 2, 2 + s(), c)}`,
    `Q${at(1, 2 + s(), c * 1.5, 1 + s())}`,
  ].join('')
}

/** 赤ペンで囲んだ丸。書き終わりが重なる */
export function loopInk(w: number, h: number) {
  const a = w / 2
  const b = h / 2
  const s = () => shake(4)
  return [
    `M${at(a * 0.6, -h * 0.12)}`,
    `C${at(-w * 0.04, -h * 0.16 + s(), -w * 0.06, h * 0.3, -w * 0.03, b)}`,
    `C${at(0, h * 1.22 + s(), a, h * 1.18, a * 1.3, h * 1.1)}`,
    `C${at(w * 1.05, h * 1.06, w * 1.07, b, w * 1.02, h * 0.3)}`,
    `C${at(w * 0.98, -h * 0.18 + s(), a * 0.8, -h * 0.26, a * 0.2, h * 0.06)}`,
  ].join('')
}

/** 消し線。縦書きの言葉は、縦に消す */
export const strikeInk = (w: number, h: number) =>
  h > w * 1.3 ? lineInk(w * 0.55, -3, w * 0.45, h + 4) : lineInk(-3, h * 0.55, w + 4, h * 0.45)

const wobble = (angle: number) => 1 + 0.025 * Math.sin(angle * 2.3 + 1) + 0.015 * Math.sin(angle * 5.1)

/** はなまるの花びら */
export function petalsInk(cx: number, cy: number, r: number, petals = 9) {
  let path = ''
  for (let i = 0; i <= petals; i++) {
    const angle = (i * 2 * Math.PI) / petals - 1.6
    const point = (turn: number, scale: number) =>
      at(cx + Math.cos(turn) * r * scale * wobble(turn + i), cy + Math.sin(turn) * r * scale * wobble(turn + i))
    path += i ? `Q${point(angle - Math.PI / petals, 1.6)} ${point(angle, 1)}` : `M${point(angle, 1)}`
  }
  return path
}

/** はなまるの うず */
export function spiralInk(cx: number, cy: number, r: number) {
  let path = ''
  for (let i = 0; i <= 240; i++) {
    const angle = i * 0.079
    const reach = r * (0.08 + (0.92 * i) / 240) * wobble(angle)
    path += (i ? 'L' : 'M') + at(cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach)
  }
  return path
}

export type Box = { left: number; right: number; top: number; bottom: number }

const center = ({ left, right }: Box) => (left + right) / 2

/** 使った言葉の下から、使われた所の上へ引く矢印。間に別の行があれば、detour の側へ回りこむ */
export function arrowInk(from: Box, to: Box, between: readonly Box[], width: number, detour: 'left' | 'right') {
  const x1 = center(from)
  const y1 = from.bottom + 4
  const x2 = center(to)
  const y2 = Math.max(to.top - 3, y1 + 9)
  const dx = x2 - x1
  const dy = y2 - y1
  const inWay = between.filter(({ top, bottom }) => top > from.bottom - 4 && bottom < to.top + 4)
  let shaft: string
  let comeFrom: { x: number; y: number }
  if (inWay.length) {
    const right = Math.max(...inWay.map((box) => box.right)) + 14
    const left = Math.min(...inWay.map((box) => box.left)) - 14
    const goLeft = right > width - 6 || (detour === 'left' && left > 4)
    const side = goLeft ? Math.max(left, 4) : right
    const half = (y1 + y2) / 2
    comeFrom = { x: x2 + (side - x2) * 0.45, y: y2 - Math.min(26, dy * 0.18) }
    shaft =
      `C${at(x1 + (side - x1) * 0.5, y1 + dy * 0.06, side + shake(3), half - dy * 0.3, side, half)}` +
      `C${at(side + shake(3), half + dy * 0.3, comeFrom.x, comeFrom.y, x2, y2)}`
  } else {
    // ほぼ真下なら、まっすぐにせず少しふくらませる
    const bow = Math.abs(dx) < 30 ? (dx < 0 ? -1 : 1) * Math.min(12, dy * 0.35) : 0
    comeFrom = { x: x2 + bow * 0.9 - dx * 0.12, y: y2 - dy * 0.75 }
    shaft = `C${at(x1 + bow + dx * 0.08 + shake(2), y1 + dy * 0.75, comeFrom.x + shake(2), comeFrom.y, x2, y2)}`
  }
  const angle = Math.atan2(y2 - comeFrom.y, x2 - comeFrom.x)
  const size = Math.min(13, Math.max(8, dy * 0.4))
  const barb = (turn: number) =>
    `M${at(x2, y2)}L${at(x2 + Math.cos(angle + turn) * size + shake(1), y2 + Math.sin(angle + turn) * size + shake(1))}`
  return { shaft: `M${at(x1 + shake(1.5), y1)}${shaft}`, tip: barb(2.55) + barb(-2.6) }
}
