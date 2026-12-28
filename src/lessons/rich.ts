import type { Rich, RichPart } from './types'

const partToPlain = (part: RichPart): string => {
  if (typeof part === 'string') return part
  switch (part.type) {
    case 'fraction':
      return `${part.bottom}ぶんの ${part.top}`
    case 'label':
      return part.text
    case 'emoji':
    case 'letter':
      return part.char
    case 'swatch':
    case 'shape':
      return ''
  }
}

/** 絵や印を外した文。声に出す時と、長さを数える時に使う。分数は「9ぶんの 6」 */
export const plain = (rich: Rich) => (typeof rich === 'string' ? rich : rich.map(partToPlain).join(''))
