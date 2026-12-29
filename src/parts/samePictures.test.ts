// 作り直した絵が、前の版（old/index.html）と同じかを確かめる
import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { between, oldLogic } from '../../test/old'
import type { Figure as FigureData, ShapeName } from '../lessons/types'
import { Figure } from './Figure'
import { Pon, type PonForm, type PonPose } from './Pon'
import { RichText } from './RichText'
import { Costume, Fish, Thing, type ThingName } from './Thing'

const cut = (from: string, to: string) => from + between(from, to)
const old = new Function(
  `let thing,look;${cut('const O=', 'const HEAD=')};${cut('const SUIT=', ', ALL=')};${cut('const FIG={', '\n// cells:')};` +
    `return{THINGS,FISH,FORM,PON,SUIT,FIG,use:n=>{thing=THINGS.find(t=>t.n===n)}}`,
)() as {
  THINGS: { n: ThingName; s: string }[]
  FISH: string
  FORM: Record<PonForm, unknown>
  PON: (form: PonForm | 'egg', box: number) => string
  SUIT: string
  FIG: Record<string, (...args: unknown[]) => string>
  use: (name: ThingName) => void
}
/** 前の版の pose() が口に入れる形 */
const oldMouth = new Function('c', `return ${between(".setAttribute('d',", ')}\n')}`) as (pose: PonPose) => string

/** 新しい版の CSS が使わないので外した class */
const DROPPED = /^(eyes|mouth|box|body|english|two|four|four baby)$/

/** 属性の順と、数の書き方（5.0 と 5 など）をそろえる。style と role は大きさと読み上げのためで、絵ではない */
const canonical = (markup: string) =>
  (markup.match(/<[^>]*>|[^<]+/g) ?? []).flatMap((token) => {
    if (!token.startsWith('<')) return [token]
    const name = /^<\/?([\w-]+)/.exec(token)?.[1]
    if (token.startsWith('</')) return [`</${name}>`]
    const attributes = [...token.matchAll(/\s([\w:-]+)="([^"]*)"/g)]
      .filter(([, key, value = '']) => key !== 'style' && key !== 'role' && !(key === 'class' && DROPPED.test(value)))
      .map(([, key, value = '']) => {
        const same = value.startsWith('#') ? value : value.replace(/-?(\d*\.)?\d+/g, (n) => String(Number(n)))
        return `${key}="${same}"`
      })
      .sort()
    const open = `<${[name, ...attributes].join(' ')}>`
    return token.endsWith('/>') ? [open, `</${name}>`] : [open]
  })

const expectSame = (element: ReactElement, before: string) =>
  expect(canonical(renderToStaticMarkup(element))).toEqual(canonical(before))

const POSES: PonPose[] = ['stand', 'think', 'trip', 'shock', 'dance', 'grow', 'no']
const forms: (PonForm | 'egg')[] = [...(Object.keys(old.FORM) as PonForm[]), 'egg']

/** 外側の div は前の版に無いので、中の svg だけを比べる */
const ponSvg = (form: PonForm | 'egg', pose: PonPose, holding: ThingName | null) => {
  const markup = renderToStaticMarkup(createElement(Pon, { form, pose, holding }))
  const wrapper = `<div class="pon" data-pose="${pose}">`
  expect(markup.startsWith(wrapper)).toBe(true)
  return markup.slice(wrapper.length, -'</div>'.length)
}

describe('ポン', () => {
  test('姿は19種類', () => {
    expect(forms).toHaveLength(20)
  })

  test.each(forms.flatMap((form) => [null, ...old.THINGS.map((t) => t.n)].map((holding) => [form, holding] as const)))(
    '%s 荷物 %s',
    (form, holding) => {
      old.use(holding ?? 'ドーナツ')
      let before = old.PON(form, holding ? 1 : 0)
      // たまごの口は線の色が無く見えないので、前の版の pose() の書きかえは比べない
      if (form !== 'egg') before = before.replace('M45 64q5 4 10 0', oldMouth('stand'))
      expect(canonical(ponSvg(form, 'stand', holding))).toEqual(canonical(before))
    },
  )

  test.each(POSES)('表情 %s の口', (pose) => {
    expect(ponSvg('chibi', pose, null)).toContain(`<path d="${oldMouth(pose)}"`)
  })
})

describe('品物とおやつ', () => {
  test.each(old.THINGS.map((t) => [t.n, t.s] as const))('%s', (name, before) => {
    expectSame(createElement(Thing, { name }), before)
  })

  test('さかなと きぐるみ', () => {
    expectSame(createElement(Fish), old.FISH)
    expectSame(createElement(Costume), old.SUIT)
  })
})

const figures: [FigureData, string, unknown[]][] = [
  ...[
    [1, 0],
    [3, 25],
    [11, 55],
  ].map(([hour = 0, minute = 0]): [FigureData, string, unknown[]] => [
    { type: 'clock', hour, minute },
    'clock',
    [hour, minute],
  ]),
  [{ type: 'graph', unit: 5, values: [3, 9, 6] }, 'graph', [5, [3, 9, 6]]],
  [{ type: 'cake', first: 2, second: 3, pieces: 9 }, 'cake', [2, 3, 9]],
  [{ type: 'balls', radius: 4, count: 3 }, 'balls', [4, 3]],
  [{ type: 'triangle', side: 7, base: 5 }, 'tri', [7, 5]],
  [{ type: 'triangle', side: 5, base: 9 }, 'tri', [5, 9]],
  [{ type: 'dots', groups: [8, 5], compare: false }, 'dots', [[8, 5]]],
  [{ type: 'dots', groups: [12, 7], compare: true }, 'dots', [[12, 7], 1]],
  [{ type: 'tens', tens: 3, ones: 7, added: 6 }, 'tens', [3, 7, 6]],
  [{ type: 'queue', people: 8 }, 'line', [8]],
  [{ type: 'ruler', start: 2, end: 9 }, 'ruler', [2, 9]],
  [
    { type: 'passage', text: 'ポンは 言った。「なんで？」と。ねた！ おわり' },
    'text',
    ['ポンは 言った。「なんで？」と。ねた！ おわり'],
  ],
]

describe('図', () => {
  test.each(figures)('%o', (figure, name, args) => {
    old.use('おにぎり')
    // 文章の段落は、前の版の class の名前だけ変えた
    const before = old.FIG[name]?.(...args).replace('class="para"', 'class="passage"') ?? ''
    expectSame(createElement(Figure, { figure, thing: 'おにぎり' }), before)
  })
})

describe('文の中の印', () => {
  const shapes: [ShapeName, string][] = oldLogic.SHAPE.map((s: { en: ShapeName; s: string; d: string }) => [
    s.en,
    s.d.slice(0, -s.s.length),
  ])
  test.each(shapes)('形 %s', (shape, before) => {
    // class の名前を変え、読み上げから外した
    expectSame(
      createElement(RichText, { text: [{ type: 'shape', shape }] }),
      before.replace('class="kt"', 'class="shape" aria-hidden="true"'),
    )
  })

  test('声の印は出さず、英語は lang をつける', () => {
    const markup = renderToStaticMarkup(createElement(RichText, { text: '‹I like› …の あと|‹B›' }))
    expect(markup).toBe('<span lang="en">I like</span> …の あと <span lang="en">B</span>')
  })

  test('分数は「ぶんの」と読む', () => {
    const markup = renderToStaticMarkup(createElement(RichText, { text: [{ type: 'fraction', top: 6, bottom: 9 }] }))
    expect(markup).toBe('<span class="fraction" role="img" aria-label="9ぶんの 6"><span>6</span><span>9</span></span>')
  })
})
