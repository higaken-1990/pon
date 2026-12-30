// 作り直す前の版（old/index.html）を動かし、同じ種なら同じ問題が出るかを照らす。公開版を入れ替えたら消す
import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import type { ColumnQuestion, Figure, Question, Rich, RichPart, Skill, ThinkingQuestion } from '../src/lessons/types'
import { seeded } from '../src/lessons/random'

/** 前の版から、わざと変えた文。[前, 今] */
const REWORDED = [
  // もらう話なのに「あげた」と言っていた
  ['は もう あげたから、のこりは…？', 'は もう つかったから、のこりは…？'],
  ['あげた ぶんは もう ないから、', '10を つくるのに つかったから、'],
  ['あげても へらないよ。まほうだよ', 'つかっても へらないよ。まほうだよ'],
  // 着ぐるみを着ているのは、今は一部の姿だけ
  ['せなかの チャックは、ないしょ', 'からだの かたちは、よこく なく かわります'],
  ['きぐるみの 中は、ちょっと あつい', 'つぎは なにに まちがえようかな'],
  ['よいしょ…きぐるみ、おもい！', 'よいしょ…こたえも さかさまに なった！'],
] as const
const html = REWORDED.reduce(
  (text, [before, after]) => {
    if (text.split(before).length !== 2) throw new Error(`前の版に1つだけあるはず: ${before}`)
    return text.replace(before, after)
  },
  readFileSync(new URL('../old/index.html', import.meta.url), 'utf8'),
)
export const between = (from: string, to: string) => {
  const body = html.split(from)[1]?.split(to)[0]
  if (body === undefined) throw new Error(`前の版に見つからない: ${from}`)
  return body
}
const run = (code: string) => new Function(code)() as Record<string, any>

export const oldLogic = run(
  `${between('/*LOGIC*/', '/*END*/')};return{make,step,STEP,BANK,koku,EN,eigo,yomi,koe,kazu,nu,SHAPE,COLOR}`,
)
/** 前の版の、教えることの表・コース・せりふ・育ち方・保存。中身は略した名前のまま */
export const oldGame = run(
  `const TEACH${between('const TEACH', 'const COURSE')};const COURSE${between('const COURSE', ', kinds=')}` +
    `,kinds=c=>Object.keys(TEACH).filter(k=>String(TEACH[k].g||3)===c);const HIRA${between('const HIRA', '\n')}` +
    `\nconst NEED${between('const NEED', 'const EGG')};const LINE${between('const LINE', 'let voice')}` +
    `;const fresh${between('const fresh', 'let DB')};return{TEACH,COURSE,HIRA,NEED,FORM,LAST,child,LINE,MUR,POKE,fresh,load}`,
)

const partToHtml = (part: RichPart): string => {
  if (typeof part === 'string') return part
  switch (part.type) {
    case 'fraction':
      return `<span class="fr"><i>${part.top}</i><i>${part.bottom}</i></span>`
    case 'label':
      return `<small>${part.text}</small>`
    case 'emoji':
      return `<i class="e">${part.char}</i>`
    case 'letter':
      return `<b class="abc">${part.char}</b>`
    case 'swatch':
      return `<i class="iro" style="background:${oldLogic.COLOR.find((c: any) => c.en === part.color).c}"></i>`
    case 'shape': {
      const shape = oldLogic.SHAPE.find((s: any) => s.en === part.shape)
      return shape.d.slice(0, -shape.s.length)
    }
  }
}
export const toHtml = (rich: Rich) => (typeof rich === 'string' ? rich : rich.map(partToHtml).join(''))

const oldFigure = (figure: Figure | undefined, listening: boolean): unknown[] | undefined => {
  if (listening) return ['kiku']
  if (!figure) return undefined
  switch (figure.type) {
    case 'clock':
      return ['clock', figure.hour, figure.minute]
    case 'graph':
      return ['graph', figure.unit, figure.values]
    case 'cake':
      return ['cake', figure.first, figure.second, figure.pieces]
    case 'balls':
      return ['balls', figure.radius, figure.count]
    case 'triangle':
      return ['tri', figure.side, figure.base]
    case 'dots':
      return figure.compare ? ['dots', figure.groups, 1] : ['dots', figure.groups]
    case 'tens':
      return ['tens', figure.tens, figure.ones, figure.added]
    case 'queue':
      return ['line', figure.people]
    case 'ruler':
      return ['ruler', figure.start, figure.end]
    case 'passage':
      return ['text', figure.text]
  }
}

const thinkingToOld = (q: ThinkingQuestion) => ({
  story: toHtml(q.story),
  good: q.good.map((l) => ({ d: toHtml(l.text), s: l.voice })),
  pon: q.pon.map((l) => ({ d: toHtml(l.text), s: l.voice })),
  bad: q.wrongAt,
  opts: q.choices.map(toHtml),
  hint: q.hint,
  oops: q.oops,
  ok: q.reason,
  fig: oldFigure(q.figure, q.listening !== undefined),
  lay: { rows: 'rows', sentence: 'bun', equation: 'yoko' }[q.layout],
  en: q.listening?.english,
  mane: q.listening?.focus,
  w: q.listening?.word,
  mae: q.listening?.opening,
})
const columnToOld = (q: ColumnQuestion) => ({
  op: q.operator,
  a: q.a,
  b: q.b,
  ans: q.answer,
  good: q.good.map((c) => ({ d: c.digit, s: c.voice, k: c.carry })),
  pon: q.pon.map((c) => ({ d: c.digit, s: c.voice, k: c.carry })),
})

const clean = (value: unknown) => JSON.parse(JSON.stringify(value))

/** 前の版の1問から、画面で使わない v（作る途中の数）と、wrong を外す */
export function fromOld(q: any) {
  const { story, good, pon, bad, opts, hint, oops, ok, fig, lay = 'rows', en, mane, w, mae } = q
  return clean({ story, good, pon, bad, opts, hint, oops, ok, fig, lay, en, mane, w, mae })
}
/** 新しい版の1問を、前の版の形に直す */
export const toOld = (q: Question) => clean(q.form === 'column' ? columnToOld(q) : thinkingToOld(q))

/** 前の版が作る問題。国語は選び方が変わったので、ここでは作らず oldLogic.BANK と koku で1問ずつ比べる */
export function oldQuestion(id: string, thing: string) {
  const teach = oldGame.TEACH[id]
  if (teach.op) {
    const { op, a, b, ans, good, pon } = oldLogic.make(teach.op, id)
    return clean({ op, a, b, ans, good, pon })
  }
  return fromOld(oldLogic.EN[id] ? oldLogic.eigo(id) : oldLogic.step(id, thing))
}

/** 同じ種なら、前の版と同じ問題が出るか */
export function expectSameAsOld(skill: Skill, seeds: number, thing = 'ドーナツ') {
  for (let seed = 0; seed < seeds; seed++) {
    const before = seeded(seed, () => oldQuestion(skill.id, thing))
    const after = toOld(seeded(seed, () => skill.make(thing)))
    if (JSON.stringify(before) !== JSON.stringify(after)) expect(after, `${skill.id} 種${seed}`).toEqual(before)
  }
}

/** 教える言葉と、3学期の単元かどうかが、前の版と同じか */
export function expectSameTeaching(skill: Skill) {
  const { ok, ng, got, late } = oldGame.TEACH[skill.id]
  const { reason, jokes, learned } = skill.teaching
  expect({ reason, jokes: jokes.map((j) => [j.say, j.reply]), learned, late: skill.late ?? false }).toEqual({
    reason: ok,
    jokes: ng,
    learned: got,
    late: Boolean(late),
  })
}
