// 集めたログを、人と AI が読める文に直す。問題は、ログの種から同じ物を作り直して見せる
import { differs, drawQuestion, fingerprint, type Button, type GameNote, type Phase } from '../game/game'
import { columnNumber } from '../game/column-lines'
import { COURSES } from '../lessons'
import type { Question, Rich } from '../lessons/types'
import { isLine, type Line } from './log'

/** DB の1行 */
export type Row = { device: string; n: number; at: number; what: string; detail: string }

type Asked = Extract<GameNote, { what: 'question' }>

/** 国語は一覧から順に出すので、同じ問題が回ってくるまで引き直す */
const MOST_DRAWS = 500

/** ログに出た問題を作り直す。その後に問題を直していたら、作れないので null */
export function redrawQuestion({ course: id, skill: skillId, thing, seed, print, right }: Asked) {
  const course = COURSES[id]
  const skill = course.skills.find((one) => one.id === skillId)
  if (!skill) return null
  for (let i = 0; i < MOST_DRAWS; i++) {
    const drawn = drawQuestion({ course, skill, thing, seed, right })
    if (fingerprint(drawn.question) === print) return drawn
  }
  return null
}

const plain = (rich: Rich | undefined): string =>
  rich === undefined || typeof rich === 'string'
    ? (rich ?? '？')
    : rich
        .map((part) => {
          if (typeof part === 'string') return part
          if (part.type === 'fraction') return `${part.top}/${part.bottom}`
          if (part.type === 'label') return `${part.text}: `
          if (part.type === 'swatch') return `[${part.color}]`
          return part.type === 'shape' ? `[${part.shape}]` : part.char
        })
        .join('')

const PHASES: Readonly<Record<Phase, string>> = {
  egg: 'たまごを出した',
  opening: 'やらかしの結末を見せた',
  writing: 'ポンが書き始めた',
  asking: '「あってる？」と聞いた',
  waiting: 'ポンが待っている',
  lost: 'まちがえたまま答えを出した',
  choosing: '正しい答えを選ぶ所へ',
  teaching: 'わけを選ぶ所へ',
  rewriting: 'ポンが書き直した',
  praise: 'はなまるを待っている',
  snack: 'おやつを選ぶ所へ',
  growing: 'ポンが育っている',
  ready: '次へ進める',
  goodbye: 'おわりの画面',
}
const BUTTONS: Readonly<Record<Button, string>> = {
  hold: 'まって！',
  approve: 'ぜんぶ あってる！',
  hurry: 'はやく',
  reread: 'ゆっくり読む',
  listen: 'もう一度きく',
  poke: 'ポンをつついた',
  flower: 'はなまるをかいた',
  smallFlower: 'はなまるが小さすぎた',
  snack: 'おやつをあげた',
  newEgg: '新しいたまご',
  fight: '親玉に挑んだ',
  goodbye: 'おわる',
  close: '表紙へもどる',
  startOver: 'さいしょから',
  unclear: 'わかりにくい',
}
const mark = (right: boolean) => (right ? '○' : '×')

function questionText(question: Question, story: Rich): string[] {
  if (question.form === 'column') {
    const { operator, a, b, answer, pon } = question
    return [`${a} ${operator} ${b} = ${answer}（ポンの答え ${columnNumber(pon)}）`]
  }
  return [
    plain(story),
    ...question.pon.map((line, index) => {
      const fix = differs(question, index) ? ` ← 正しくは ${plain(question.good[index]?.text)}` : ''
      return `  ${index + 1}行目: ${plain(line.text)}${fix}`
    }),
  ]
}

function say(line: Line, asked: Question | null): string[] {
  switch (line.what) {
    case 'start':
      return [`開いた（版 ${line.version}、画面 ${line.width}×${line.height}）`]
    case 'hide':
      return ['画面が隠れた']
    case 'show':
      return ['画面に戻った']
    case 'error':
      return [`エラー ${line.name}`]
    case 'phase':
      return [PHASES[line.phase]]
    case 'press':
      return [`「${BUTTONS[line.button]}」`]
    case 'circle':
      return [
        `${mark(line.right)} ${asked?.form === 'column' ? `右から${line.line + 1}けた目` : `${line.line + 1}行目`}を囲んだ`,
      ]
    case 'choose': {
      const choice = asked?.form === 'thinking' ? plain(asked.choices[line.choice]) : line.choice
      return [`${mark(line.right)} 答えに「${choice}」を選んだ`]
    }
    case 'teach':
      return [line.joke < 0 ? '○ 正しいわけを選んだ' : `× とぼけたわけ（${line.joke + 1}つ目）を選んだ`]
    case 'question': {
      const course = COURSES[line.course]
      const skill = course.skills.find(({ id }) => id === line.skill)
      const drawn = redrawQuestion(line)
      return [
        `問題: ${course.name} ${skill?.teaching.learned}（${line.skill}）${line.right ? '。ポンは正しい' : ''}`,
        ...(drawn
          ? questionText(drawn.question, drawn.story)
          : ['（この問題は、今の版では作り直せない。その時の版で読む）']),
      ]
    }
  }
}

const clock = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', timeStyle: 'medium', dateStyle: 'short' })

const inOrder = (a: Row, b: Row) => a.device.localeCompare(b.device) || a.n - b.n

/** 端末ごとに、起きた順に並べた文にする。( ) は、前の行からの秒数 */
export function readLog(rows: readonly Row[]): string[] {
  const text: string[] = []
  let before = null as { device: string; line: Line } | null
  let asked = null as Question | null
  for (const { device, n, at, what, detail } of rows.toSorted(
    (a, b) => a.device.localeCompare(b.device) || a.n - b.n,
  )) {
    const line: unknown = { ...JSON.parse(detail), what, n, at }
    if (!isLine(line)) {
      text.push(`（読めない行 ${n}）`)
      continue
    }
    if (before?.device !== device) {
      text.push(`■ 端末 ${device.slice(0, 8)}`)
      before = null
      asked = null
    }
    const missing = before ? n - before.line.n - 1 : 0
    if (missing > 0) text.push(`（${missing} 行 届いていない）`)
    if (line.what === 'question') asked = redrawQuestion(line)?.question ?? null
    const wait = before ? Math.round((at - before.line.at) / 1000) : 0
    const [first, ...rest] = say(line, asked)
    text.push(`${clock.format(at)} (${wait}秒) ${first}`, ...rest.map((each) => `    ${each}`))
    before = { device, line }
  }
  return text
}

/** 「わかりにくい」と伝えられた問題だけを、調べるのに要る物と一緒に出す（調べ方は docs/unclear.md） */
export function readUnclear(rows: readonly Row[]): string[] {
  type Part = { version: string; asked: Asked; rows: Row[] }
  const parts: Part[] = []
  let version = '不明'
  let part = null as Part | null
  for (const row of rows.toSorted(inOrder)) {
    if (part?.rows[0]?.device !== row.device) part = null
    const line: unknown = { ...JSON.parse(row.detail), what: row.what, n: row.n, at: row.at }
    if (!isLine(line)) continue
    if (line.what === 'start') {
      version = line.version
      part = null
    } else if (line.what === 'question') {
      part = { version, asked: line, rows: [] }
      parts.push(part)
    }
    part?.rows.push(row)
  }
  const has = (each: Part, what: string, detail: RegExp) =>
    each.rows.filter((row) => row.what === what && detail.test(row.detail)).length
  const isUnclear = (each: Part) => has(each, 'press', /"unclear"/) > 0
  return parts.filter(isUnclear).flatMap(({ version: made, asked, rows: own }, index) => {
    const same = parts.filter(({ asked: other }) => other.course === asked.course && other.skill === asked.skill)
    const wrong = (what: string, detail: RegExp) => same.reduce((sum, each) => sum + has(each, what, detail), 0)
    const drawn = redrawQuestion(asked)
    const skill = COURSES[asked.course].skills.find(({ id }) => id === asked.skill)
    return [
      `## ${index + 1}. ${asked.course} の ${asked.skill}（版 ${made}）`,
      '',
      `この種類は ${same.length}回 出て、「わかりにくい」は ${same.filter(isUnclear).length}回。まちがえた数は、囲む ${wrong('circle', /"right":false/)}回、答え ${wrong('choose', /"right":false/)}回、わけ ${wrong('teach', /"joke":\d/)}回`,
      '',
      ...readLog(own),
      '',
      drawn
        ? JSON.stringify({ ...drawn, jokes: skill?.teaching.jokes }, null, 1)
        : `今の版では作り直せない。git switch --detach ${made} で、その時の版にして読む`,
      '',
    ]
  })
}
