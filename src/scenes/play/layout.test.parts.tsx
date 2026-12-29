// どの問題も、画面を動かさずに読めて押せること。全種類を、5つの大きさの画面に並べて測る。
// 時間がかかるので、layout.1.test.tsx などに分けて同時に流す。どれが何を測るかは、ファイルの数から決める
import { createPortal } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, beforeAll, expect, test } from 'vitest'
import '../../design/theme.css'
import { differs, Game, sameText, type Page, type Stage } from '../../game/game'
import { columnOops } from '../../game/column-lines'
import { LINES, SPEECH } from '../../game/lines'
import { newSaveData } from '../../game/save'
import { COURSES } from '../../lessons'
import type { Course, Skill } from '../../lessons/types'
import { Grain } from '../../parts/Grain'
import { Play } from './Play'

const SCREENS = [
  ['タブレットの縦', 800, 1180],
  ['タブレットの横', 1180, 760],
  // 遊んだ記録に残っていた大きさ。ブラウザの帯の分だけ、背が低い
  ['背の低い横', 1280, 627],
  ['スマホ', 390, 760],
  ['小さいスマホ', 360, 640],
] as const
/** 問題はくじ引きなので、たくさん作って、長い物だけを測る。数を減らすと、日によって落ちたり通ったりする */
const DRAWS = 80
/** 指で押せる大きさ */
const FINGER = 43.5
/** 手描きの線や紙の傾きで、枠から少し出てよい長さ */
const SWAY = 13

const never = () => new Promise<void>(() => {})
const still: Stage = {
  speak: never,
  hush() {},
  sound() {},
  music() {},
  wait: never,
  now: () => new Date(),
  calm: () => true,
  store() {},
  note() {},
}

const longest = (texts: readonly string[]) => texts.toSorted((a, b) => b.length - a.length)[0] ?? ''

/** 1ページの、字がいちばん多くなる4つの場面。せりふは、そこで言う中でいちばん長い物 */
function scenesOf(game: Game): Page[] {
  const { page } = game.getState()
  if (!page) throw new Error('ページが無い')
  const { question, skill, reason, thing, priceInYen } = page
  const written = question.pon.length
  const found = question.pon.findIndex((_, index) => differs(question, index))
  const choices =
    question.form === 'column'
      ? [...'1234567890']
      : question.choices.filter((choice) => !sameText(choice, question.pon[found]?.text))
  const reasons = [{ say: reason, reply: null }, ...skill.teaching.jokes]
  const corrected = { ...page, written, found, corrected: true, byChild: true }
  const oops = question.form === 'column' ? columnOops(question, thing, priceInYen) : question.oops
  const say = (...texts: string[]) => ({ say: { ...page.say, text: longest(texts) } })
  return [
    // ポンが答えを出した後（lost）も、枠の形は同じ
    { ...page, phase: 'asking', tension: 2, written, ...say(`${oops} ${longest([...LINES.excuse, ...LINES.help])}`) },
    { ...page, phase: 'choosing', written, found, choices, ...say(SPEECH.whatIsIt(longest(LINES.caught))) },
    { ...corrected, phase: 'teaching', reasons, ...say(...skill.teaching.jokes.map(({ reply }) => reply)) },
    { ...corrected, phase: 'praise', mended: written, ...say(SPEECH.drawFlower(longest(LINES.thanks))) },
  ]
}

const seen = (element: HTMLElement) =>
  element.offsetParent !== null && getComputedStyle(element).visibility !== 'hidden'
const named = (element: HTMLElement) => `「${(element.ariaLabel ?? element.innerText).slice(0, 20)}」`

/** 枠から出た物、押しにくい物、読みにくい字、重なった考え */
function troubles(screen: HTMLElement): string[] {
  const all = (selector: string) => [...screen.querySelectorAll<HTMLElement>(selector)].filter(seen)
  const found: string[] = []
  for (const frame of all('.bar, .says, .board, .tool')) {
    const outer = frame.getBoundingClientRect()
    for (const each of frame.querySelectorAll<HTMLElement>('.bubble, .slip, .words, .sum, .todo, button')) {
      if (!seen(each)) continue
      const { top, right, bottom, left } = each.getBoundingClientRect()
      const out = Math.max(outer.top - top, bottom - outer.bottom, outer.left - left, right - outer.right)
      if (out > SWAY) found.push(`${frame.className} から ${Math.round(out)}px 出た ${named(each)}`)
    }
  }
  for (const label of all('button > [data-measure]')) {
    const [inner, outer] = [label.getBoundingClientRect(), label.parentElement?.getBoundingClientRect()]
    if (outer && (inner.height > outer.height || inner.left < outer.left || inner.right > outer.right))
      found.push(`ボタンから字が出た ${named(label)}`)
  }
  for (const button of all('button')) {
    const { width, height } = button.getBoundingClientRect()
    if (Math.min(width, height) < FINGER) found.push(`押す所が小さい ${named(button)}`)
  }
  for (const text of all('.story, .passage, .line, .ink-button > span, .bubble p, .todo'))
    if (Number.parseFloat(getComputedStyle(text).fontSize) < 15) found.push(`字が小さい ${named(text)}`)
  // ふだは、枠から出さず、問題の字にも重ねない
  const label = all('.slip > .label')[0]?.getBoundingClientRect()
  if (!label) found.push('「もんだい」のふだが無い')
  const board = all('.board')[0]?.getBoundingClientRect()
  if (label && board && board.top - label.top > 3) found.push('ふだが 枠から出た')
  for (const text of all('.story')) {
    const range = document.createRange()
    range.selectNodeContents(text)
    const top = Math.min(...[...range.getClientRects()].map((box) => box.top))
    if (label && label.bottom - top > 3)
      found.push(`ふだが ${Math.round(label.bottom - top)}px 重なった ${named(text)}`)
  }
  for (const group of ['.words', '.bar > *']) {
    const each = all(group).map((element) => ({ element, box: element.getBoundingClientRect() }))
    each.forEach((one, index) => {
      for (const other of each.slice(index + 1)) {
        const wide = Math.min(one.box.right, other.box.right) - Math.max(one.box.left, other.box.left)
        const high = Math.min(one.box.bottom, other.box.bottom) - Math.max(one.box.top, other.box.top)
        if (wide > 4 && high > 4) found.push(`重なった ${named(one.element)} ${named(other.element)}`)
      }
    })
  }
  return found
}

/** 線を引き、字の大きさが決まるまで待つ */
const settled = async () => {
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame)
}

type Screen = { name: string; scene: number; notebook: HTMLElement }
let root: Root
let screens: Screen[]

/** 決まった大きさの画面を作る。transform を付けると、中の position: fixed はこの中に収まる */
function makeScreen(name: string, width: number, height: number, scene: number): Screen {
  const frame = document.createElement('div')
  Object.assign(frame.style, {
    position: 'absolute',
    transform: 'translate(0)',
    width: `${width}px`,
    height: `${height}px`,
    // 場所と大きさだけを測る。20枚を描くのは遅く、GitHub の機械では2分半かかる
    opacity: '0',
  })
  const notebook = document.createElement('div')
  notebook.className = 'notebook'
  frame.append(notebook)
  document.body.append(frame)
  return { name, scene, notebook }
}

const openOnly = (course: Course, skill: Skill) => {
  const game = new Game(newSaveData(), still)
  // 出したい種類だけを残す代わりに、ほかを全部「教えた」ことにすると、必ず出る
  const known = course.skills.filter((each) => each !== skill).map(({ id }) => id)
  const save = game.getState().save
  const taught = new Game(
    { ...save, courses: { ...save.courses, [course.id]: { ...save.courses[course.id], known, form: 'ami' } } },
    still,
  )
  taught.open(course.id)
  return taught
}

const lengthOf = (value: unknown) => JSON.stringify(value ?? '').length
/** 枠に入れるのがむずかしい問題を選ぶ */
function hardest(games: readonly Game[]) {
  const pageOf = (game: Game) => game.getState().page
  const measures: ((page: Page) => number)[] = [
    // 問題と考えの全部
    ({ story, question }) =>
      lengthOf(story) + (question.form === 'thinking' ? lengthOf([question.figure, question.good, question.pon]) : 0),
    // いちばん長い1行
    ({ question }) =>
      question.form === 'thinking'
        ? Math.max(...[...question.good, ...question.pon].map(({ voice }) => voice.length))
        : question.good.length,
    // いちばん長い選択肢
    ({ question }) => (question.form === 'thinking' ? Math.max(...question.choices.map(lengthOf)) : 0),
    // 結末のせりふ
    ({ question, thing, priceInYen }) =>
      (question.form === 'column' ? columnOops(question, thing, priceInYen) : question.oops).length,
  ]
  return measures.flatMap((measure) => {
    const score = (game: Game) => {
      const page = pageOf(game)
      return page ? measure(page) : 0
    }
    return games.toSorted((a, b) => score(b) - score(a)).slice(0, 1)
  })
}

const FILES = Object.keys(import.meta.glob('./layout.*.test.tsx'))

/** url: 呼んだテストのファイル（import.meta.url） */
export function testLayout(url: string) {
  const mine = FILES.findIndex((file) => url.includes(file.slice(1)))
  const all = Object.values(COURSES).flatMap((course) => course.skills.map((skill) => ({ course, skill })))
  beforeAll(async () => {
    screens = SCREENS.flatMap(([name, width, height]) =>
      [0, 1, 2, 3].map((scene) => makeScreen(name, width, height, scene)),
    )
    root = createRoot(document.body.appendChild(document.createElement('div')))
    await Promise.all([...document.fonts].map((font) => font.load()))
  })
  afterAll(() => root.unmount())
  test.for(all.filter((_, index) => index % FILES.length === mine))(
    '$course.id $skill.id',
    async ({ course, skill }) => {
      const found: string[] = []
      const games = Array.from({ length: DRAWS }, () => openOnly(course, skill))
      for (const [time, game] of hardest(games).entries()) {
        expect(game.getState().page?.skill.id).toBe(skill.id)
        // 親玉と勝負している時の画面も、交ぜて測る
        const fighting = { look: 'oyadama', fight: { left: 10, hearts: 5 } } as const
        const scenes = scenesOf(game).map((page) => (time % 2 ? { ...page, ...fighting } : page))
        root.render(
          <>
            <Grain />
            {screens.map(({ name, scene, notebook }) => {
              const page = scenes[scene]
              const progress = game.getState().save.courses[course.id]
              const play = page && (
                <Play page={page} game={game} course={course} progress={progress} onBook={() => {}} canSend />
              )
              return play && createPortal(play, notebook, `${name} ${scene} ${skill.id} ${time}`)
            })}
          </>,
        )
        await settled()
        for (const { name, scene, notebook } of screens) {
          expect(notebook.querySelector('.story')?.textContent).toBeTruthy()
          found.push(...troubles(notebook).map((trouble) => `${name} ${scenes[scene]?.phase}: ${trouble}`))
        }
      }
      expect(found).toEqual([])
    },
  )
}
