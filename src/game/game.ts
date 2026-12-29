// 遊びの進行。画面も音も知らない。声・音・待ち時間は Stage で受け取り、今の様子を State で出す
import { COURSES } from '../lessons'
import { forFirstGrade } from '../lessons/kana'
import { deal, take } from '../lessons/random'
import type { Course, CourseId, Joke, Question, Rich, RichPart, Skill } from '../lessons/types'
import { columnHint, columnNumber, columnOops, columnStory } from './column-lines'
import {
  canHatchEgg,
  changeForm,
  countHelp,
  FORMS,
  formAfterSnack,
  hatchEgg,
  newProgress,
  nextGrowth,
  type CourseProgress,
  type FormId,
  type Snack,
} from './growth'
import { addEntry } from './homework'
import { LINES, MURMURS, POKE_REPLIES, SPEECH, THING_NAMES, type ThingName } from './lines'
import { drawSkill, newOrder } from './order'
import type { SaveData, Subject } from './save'

export type SoundName =
  | 'pencil'
  | 'trip'
  | 'boing'
  | 'swipe'
  | 'stamp'
  | 'oops'
  | 'rain'
  | 'fanfare'
  | 'penCircle'
  | 'found'
  | 'right'
  | 'wrong'
  | 'nope'
  | 'joke'
  | 'understood'
  | 'combo'
  | 'morph'

export type MusicScene = 'none' | 'writing' | 'asking' | 'done' | 'goodbye'

/** 進行が外の世界に頼むこと */
export type Stage = {
  /** 前の声を止めて話す。言い終わると終わる */
  speak(text: string, options?: { slow?: boolean }): Promise<void>
  hush(): void
  sound(name: SoundName, value?: number): void
  music(scene: MusicScene, tension?: Tension): void
  wait(ms: number): Promise<void>
  now(): Date
  /** 動きを減らす設定の端末か */
  calm(): boolean
  store(save: SaveData): void
}

export type Tension = 0 | 1 | 2
export type Pose = 'stand' | 'think' | 'trip' | 'shock' | 'dance' | 'grow' | 'no'

export type Phase =
  /** やらかしの結末を見せる */
  | 'opening'
  /** ポンが考えを書いている */
  | 'writing'
  /** 「あってる？」と聞き、そのうち答えを出してしまう */
  | 'asking'
  /** ポンを待たせている */
  | 'waiting'
  /** まちがえたまま出してしまった */
  | 'lost'
  /** 囲んだ所の、正しい答えを選ぶ */
  | 'choosing'
  /** わけを教える */
  | 'teaching'
  /** ポンが書き直している */
  | 'rewriting'
  /** はなまるを待っている */
  | 'praise'
  | 'snack'
  | 'growing'
  /** 次のページへ進める */
  | 'ready'
  | 'goodbye'

export type Reading = { part: 'story' | 'passage' | 'line' | 'english'; index: number } | null

export type Reason = { say: string; reply: string | null }

export type Page = {
  /** 何枚目か。画面を作り直す目印 */
  id: number
  phase: Phase
  skill: Skill
  question: Question
  story: Rich
  thing: ThingName
  priceInYen: boolean
  /** 正しいわけ */
  reason: string
  /** ポンが書いた行の数 */
  written: number
  /** 書き直した行の数。書き直していない時は null */
  mended: number | null
  /** 囲んだ行（筆算では右からの位） */
  found: number | null
  /** 正しい答えが分かった後か */
  corrected: boolean
  choices: readonly Rich[]
  /** もう選んでちがっていた答えの番号 */
  triedChoices: readonly number[]
  reasons: readonly Reason[]
  triedReasons: readonly number[]
  tension: Tension
  fast: boolean
  /** 子どもが自分で決めたか。見ていただけなら数えない */
  byChild: boolean
  reading: Reading
  say: { id: number; text: string; pose: Pose }
  look: FormId | 'egg'
  /** 育った時の知らせ */
  grown: { name: string; how: string } | null
}

export type State = { save: SaveData; course: CourseId | null; page: Page | null }

export const sameText = (a: Rich | undefined, b: Rich | undefined) => JSON.stringify(a) === JSON.stringify(b)

/** good と pon で中身がちがう行か */
export function differs(question: Question, index: number): boolean {
  if (question.form === 'column') return question.good[index]?.digit !== question.pon[index]?.digit
  return !sameText(question.good[index]?.text, question.pon[index]?.text)
}

const lineCount = (question: Question) => question.pon.length
const isRight = (question: Question) => question.pon.every((_, index) => !differs(question, index))
const voiceOf = (question: Question, from: 'good' | 'pon', index: number) => question[from][index]?.voice ?? ''

/** 英語の全部を、声の印で囲む */
export const englishSpeech = (english: string) =>
  english
    .split('|')
    .map((sentence) => `‹${sentence}›`)
    .join(' ')

/** 句点や読点の大きな切れ目で分ける。ゆっくり読む時に、1つずつ色を付ける */
export function sentences(rich: Rich): Rich[] {
  if (typeof rich !== 'string') return [rich]
  return rich.match(/[^。？！]+[。？！]*」?\s*/g) ?? [rich]
}

const plainVoice = (rich: Rich) =>
  typeof rich === 'string' ? rich : rich.map((part) => (typeof part === 'string' ? part : voiceOfPart(part))).join('')
const voiceOfPart = (part: Exclude<RichPart, string>) =>
  part.type === 'fraction' ? `${part.bottom}ぶんの ${part.top}` : ''

const DIGITS: readonly Rich[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']

// form ごとに分けないと、good と pon の組み合わせを型が確かめられない
const makeRight = (question: Question): Question =>
  question.form === 'column' ? { ...question, pon: question.good } : { ...question, pon: question.good }

export class Game {
  #state: State
  readonly #stage: Stage
  readonly #listeners = new Set<() => void>()
  /** 今の流れの番号。変わったら、待っていた前の流れはそこでやめる */
  #run = 0
  #talk: Promise<void> = Promise.resolve()
  #hurry: () => void = () => {}
  #order = newOrder()
  #pages = 0
  #says = 0
  #combo = 0
  #startedAt = 0
  #retried = false

  constructor(save: SaveData, stage: Stage) {
    this.#state = { save, course: null, page: null }
    this.#stage = stage
  }

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener)
    return () => {
      this.#listeners.delete(listener)
    }
  }
  getState = () => this.#state

  // ---- 表紙

  chooseSubject(subject: Subject) {
    this.#store({ ...this.#state.save, subject })
  }

  /** そのコースのポンも図鑑も、最初に戻す */
  startOver(course: CourseId) {
    const { save } = this.#state
    this.#store({ ...save, courses: { ...save.courses, [course]: newProgress() } })
  }

  open(course: CourseId) {
    this.#order = newOrder()
    this.#combo = 0
    this.#pages = 0
    this.#set({ course })
    void this.next()
  }

  close() {
    this.#stop()
    this.#set({ course: null, page: null })
  }

  // ---- 1ページの流れ

  async next() {
    const course = this.#course()
    const { known } = this.#progress()
    const drawn = drawSkill(this.#order, course.skills, known)
    this.#order = drawn.order
    // 教えた種類は、結末を見せずにすぐ書く。その半分は正しい
    const quick = this.#pages > 0 && known.includes(drawn.skill.id) && Math.random() < 0.7
    const me = this.#begin()
    this.#retried = false
    this.#startedAt = this.#stage.now().getTime()
    this.#set({ page: this.#newPage(drawn.skill, quick && Math.random() < 0.5) })
    this.#stage.sound('swipe')

    const { question, skill } = this.#page()
    const listening = question.form === 'thinking' ? question.listening : undefined
    if (quick) this.#say(deal(LINES.retry).replace('@', skill.teaching.learned))
    else {
      const oops = listening?.opening ?? this.#oops()
      this.#say(
        `${deal(LINES.help)} ${oops}${question.form === 'column' ? ` ${deal(LINES.why)}` : ''}`,
        listening ? 'shock' : 'trip',
      )
      this.#stage.sound('rain')
    }
    await this.#rest(quick ? 1500 : 3000)
    if (me !== this.#run) return
    if (listening) {
      this.#say(SPEECH.listening, 'think', { quiet: true })
      await this.#stage.wait(500)
      if (me !== this.#run) return
      this.#listen(listening.english)
      await this.#rest(1200)
      if (me !== this.#run) return
    }
    await this.#write(0)
  }

  /** ポンが from 行目から書いて、「あってる？」と聞く */
  async #write(from: number) {
    const me = this.#begin()
    this.#patch({ phase: 'writing' })
    this.#stage.music('writing')
    const { question } = this.#page()
    for (let index = from; index < lineCount(question); index++) {
      this.#patch({ written: index + 1 })
      if (!(await this.#speakLine(voiceOf(question, 'pon', index), me))) return
    }
    await this.#ask()
  }

  async #speakLine(voice: string, me: number) {
    this.#say(voice, 'think', { quiet: this.#page().fast })
    this.#stage.sound('pencil')
    await this.#rest(this.#page().fast ? 260 : voice.length * 80 + 700)
    return me === this.#run
  }

  async #ask() {
    const me = this.#begin()
    const { question, priceInYen } = this.#page()
    const claim =
      question.form === 'column'
        ? SPEECH.answered(columnNumber(question.pon), priceInYen)
        : question.listening
          ? SPEECH.heard
          : question.layout === 'rows'
            ? SPEECH.thought
            : SPEECH.wrote
    this.#patch({ phase: 'asking', tension: 0 })
    this.#say(SPEECH.isItRight(deal(LINES.proud), claim))
    for (const tension of [0, 1, 2] as const) {
      this.#patch({ tension })
      this.#stage.music('asking', tension)
      await Promise.all([this.#stage.wait(4500), this.#talk])
      if (me !== this.#run) return
    }
    this.#submit()
  }

  /** ポンが答えを出す。まちがえていたら、やらかしの結末になる */
  #submit() {
    if (isRight(this.#page().question)) return this.#praise()
    const me = this.#begin()
    if (this.#page().byChild) this.#retried = true
    this.#patch({ phase: 'lost' })
    this.#stage.music('none')
    this.#stage.sound('rain')
    this.#stage.sound('oops')
    this.#say(`${this.#oops()} ${deal(LINES.excuse)}`, 'trip')
    void Promise.all([this.#stage.wait(3000), this.#talk]).then(() => {
      if (me === this.#run) void this.reread()
    })
  }

  // ---- 子どもがすること

  /** 「まって！」 */
  hold() {
    if (this.#page().phase !== 'asking') return
    this.#begin()
    this.#stage.music('none')
    this.#patch({ phase: 'waiting' })
  }

  /** 「ぜんぶ あってる！」 */
  approve() {
    if (!['asking', 'waiting', 'lost'].includes(this.#page().phase)) return
    this.#patch({ byChild: true })
    this.#submit()
  }

  /** へんだと思う所を囲む */
  circle(index: number) {
    const { phase, question, written, look } = this.#page()
    if (!['writing', 'asking', 'waiting', 'lost'].includes(phase) || index >= written) return
    const different = differs(question, index)
    if (!different || (question.form === 'thinking' && index !== question.wrongAt)) {
      this.#stage.sound('nope')
      if (phase === 'writing') return
      this.#retried = true
      this.hold()
      const sameButForgot = voiceOf(question, 'pon', index) !== voiceOf(question, 'good', index)
      this.#say(
        different
          ? SPEECH.alsoWrong
          : sameButForgot
            ? SPEECH.forgotSomething
            : SPEECH.lookElsewhere(deal(LINES.leaveIt)),
        'no',
      )
      return
    }
    this.#begin()
    this.#stage.music('none')
    if (phase === 'writing')
      this.#progressTo((progress) => ({ ...progress, earlyStops: progress.earlyStops + 1 }), look)
    const { choices, triedChoices } = this.#choicesFor(question, index)
    this.#patch({
      phase: 'choosing',
      found: index,
      byChild: true,
      choices,
      triedChoices,
    })
    this.#stage.sound('penCircle')
    this.#stage.sound('found')
    this.#say(SPEECH.whatIsIt(deal(LINES.caught)), 'shock')
  }

  #choicesFor(question: Question, index: number) {
    if (question.form === 'column') return { choices: DIGITS, triedChoices: [] }
    // ポンのまちがえた答えは、もう変だと分かっているので出さない
    const others = question.choices.filter((choice) => !sameText(choice, question.pon[index]?.text))
    return { choices: take(others, others.length), triedChoices: [] }
  }

  /** 正しい答えを選ぶ */
  choose(number: number) {
    const { phase, question, choices, triedChoices, found, skill, reason } = this.#page()
    if (phase !== 'choosing' || found === null || triedChoices.includes(number)) return
    const choice = choices[number]
    const correct = question.form === 'column' ? String(question.good[found]?.digit) : question.good[found]?.text
    const digit = question.form === 'column' ? Number(choice) : null
    if (!sameText(choice, correct)) {
      this.#retried = true
      this.#stage.sound('wrong')
      this.#patch({ triedChoices: [...triedChoices, number] })
      this.#say(`${digit === null ? SPEECH.notQuite : SPEECH.notThisDigit(digit)} ${this.#hint()}`, 'no')
      return
    }
    this.#begin()
    this.#stage.sound('right')
    const jokes = skill.teaching.jokes.map(({ say, reply }: Joke): Reason => ({ say, reply }))
    this.#patch({
      phase: 'teaching',
      corrected: true,
      reasons: take([{ say: reason, reply: null }, ...jokes], jokes.length + 1),
    })
    const got =
      digit !== null
        ? SPEECH.thatsTheDigit(digit)
        : question.form === 'thinking' && question.listening
          ? SPEECH.thatsTheWord(question.listening.word)
          : SPEECH.thatsIt
    this.#say(`${got} ${deal(LINES.askWhy)}`)
  }

  /** わけを教える */
  async teach(number: number) {
    const { phase, reasons, triedReasons, skill, question } = this.#page()
    const reason = reasons[number]
    if (phase !== 'teaching' || !reason) return
    if (reason.reply !== null) {
      this.#retried = true
      this.#stage.sound('joke')
      this.#patch({ triedReasons: [...triedReasons, number] })
      this.#say(reason.reply, 'shock')
      return
    }
    const me = this.#begin()
    this.#progressTo((progress) =>
      progress.known.includes(skill.id) ? progress : { ...progress, known: [...progress.known, skill.id] },
    )
    this.#stage.sound('understood')
    this.#patch({ phase: 'rewriting', fast: false })
    this.#say(SPEECH.rewriting(deal(LINES.understood)), 'shock')
    await this.#rest(1500)
    if (me !== this.#run) return
    const first = question.good.findIndex((_, index) => differs(question, index))
    for (let index = first; index < question.good.length; index++) {
      this.#patch({ mended: index + 1, written: Math.max(this.#page().written, index + 1) })
      // 変わらない行は、読み直さずに通りすぎる
      if (differs(question, index) && !(await this.#speakLine(voiceOf(question, 'good', index), me))) return
    }
    this.#praise()
  }

  #praise() {
    this.#begin()
    const { byChild } = this.#page()
    this.#combo = byChild ? this.#combo + 1 : 0
    if (byChild) this.#recordHelp()
    const { helped } = this.#progress()
    this.#stage.music('done')
    this.#stage.sound('combo', Math.max(this.#combo, 1))
    if (!byChild) {
      this.#patch({ phase: 'ready' })
      this.#say(SPEECH.watchedOnly, 'dance')
      return
    }
    this.#patch({ phase: 'praise' })
    this.#say(SPEECH.drawFlower(helped % 10 === 0 ? SPEECH.milestone(helped) : deal(LINES.thanks)), 'dance')
  }

  #recordHelp() {
    const { skill, question, thing, story, reason, found } = this.#page()
    const { save } = this.#state
    this.#progressTo((progress) => countHelp(progress, true))
    this.#store({
      ...this.#state.save,
      log: addEntry(save.log, {
        skill: skill.id,
        course: this.#course().id,
        retried: this.#retried,
        startedAt: this.#startedAt,
        now: this.#stage.now(),
        // 直した所が無い問題は、紙に大きく載せない
        ...(found !== null && { saved: { thing, story, reason, question } }),
      }),
    })
  }

  /** 小さすぎる丸だった */
  tooSmall() {
    if (this.#page().phase === 'praise') this.#say(SPEECH.biggerFlower, 'dance', { quiet: true })
  }

  /** はなまるをもらった。育つ時は、ここから育つ */
  async flower() {
    if (this.#page().phase !== 'praise') return
    const me = this.#begin()
    this.#stage.sound('fanfare')
    const growth = nextGrowth(this.#progress(), true)
    const { question } = this.#page()
    const listening = question.form === 'thinking' ? question.listening : undefined
    this.#patch({ phase: growth.type === 'none' ? 'ready' : 'growing' })
    this.#say(SPEECH.gotFlower, 'dance')
    if (growth.type === 'none' && !listening) return
    await Promise.all([this.#stage.wait(1900), this.#talk])
    if (me !== this.#run) return
    if (growth.type === 'grow') await this.#grow(growth.form)
    else if (growth.type === 'chooseSnack') {
      this.#patch({ phase: 'snack' })
      this.#say(SPEECH.hungry, 'shock')
    } else if (listening) this.#say(SPEECH.sayTogether(englishSpeech(listening.word)), 'dance')
  }

  async giveSnack(snack: Snack) {
    if (this.#page().phase !== 'snack') return
    await this.#grow(formAfterSnack(this.#progress().form, snack))
  }

  async #grow(form: FormId) {
    const me = this.#begin()
    const { form: before } = this.#progress()
    this.#progressTo((progress) => changeForm(progress, form), before)
    this.#patch({ phase: 'growing' })
    this.#say(SPEECH.growing, 'shock')
    await Promise.all([this.#stage.wait(1500), this.#talk])
    if (me === this.#run && (await this.#morph(before, form, me)))
      this.#born(form, SPEECH.grownStamp, SPEECH.grown(FORMS[form].line ?? ''))
  }

  async #morph(from: FormId | 'egg', to: FormId, me: number) {
    for (let step = 0; step < (this.#stage.calm() ? 0 : 9); step++) {
      this.#patch({ look: step % 2 ? from : to })
      this.#stage.sound('morph', step)
      await this.#stage.wait(300 - step * 22)
      if (me !== this.#run) return false
    }
    return me === this.#run
  }

  #born(form: FormId, how: string, line: string) {
    this.#stage.sound('fanfare')
    this.#patch({ phase: 'ready', look: form, grown: { name: FORMS[form].name, how } })
    this.#say(line, 'dance')
  }

  /** さいごまで育ったポンを図鑑へ送り、新しいたまごから始める */
  async newEgg() {
    if (!canHatchEgg(this.#progress())) return
    const me = this.#begin()
    const before = this.#progress().form
    this.#progressTo(hatchEgg, 'egg')
    const { form } = this.#progress()
    this.#patch({ phase: 'growing', grown: null })
    this.#say(SPEECH.newEgg(FORMS[before].name))
    await Promise.all([this.#stage.wait(1500), this.#talk])
    if (me !== this.#run) return
    this.#say(SPEECH.hatching, 'shock')
    await Promise.all([this.#stage.wait(1200), this.#talk])
    if (me === this.#run && (await this.#morph('egg', form, me)))
      this.#born(form, SPEECH.bornStamp, SPEECH.born(FORMS[form].line ?? ''))
  }

  // ---- いつでもできること

  /** 「はやく」。待ち時間を飛ばす */
  hurry() {
    this.#patch({ fast: true })
    this.#stage.hush()
    this.#hurry()
  }

  /** 問題と考えを、色を付けながら1つずつゆっくり読む */
  async reread() {
    const { phase, question, story } = this.#page()
    if (!['asking', 'waiting', 'lost', 'choosing', 'teaching'].includes(phase)) return
    if (phase === 'asking') this.hold()
    const me = this.#begin()
    const listening = question.form === 'thinking' ? question.listening : undefined
    this.#say(listening ? SPEECH.rereadHeard : SPEECH.rereadWritten, 'think', { slow: true })
    await Promise.all([this.#stage.wait(300), this.#talk])
    const passage =
      question.form === 'thinking' && question.figure?.type === 'passage' ? sentences(question.figure.text) : []
    const steps: { reading: Reading; voice: string }[] = [
      ...(listening
        ? [{ reading: { part: 'english' as const, index: 0 }, voice: englishSpeech(listening.english) }]
        : [
            ...sentences(story).map((text, index) => ({
              reading: { part: 'story' as const, index },
              voice: plainVoice(text),
            })),
            ...passage.map((text, index) => ({
              reading: { part: 'passage' as const, index },
              voice: plainVoice(text),
            })),
          ]),
      ...Array.from({ length: this.#page().written }, (_, index) => ({
        reading: { part: 'line' as const, index },
        voice: voiceOf(question, this.#page().corrected && index === this.#page().found ? 'good' : 'pon', index),
      })),
    ]
    for (const { reading, voice } of steps) {
      if (me !== this.#run) return
      this.#patch({ reading })
      this.#talk = this.#stage.speak(voice, { slow: true })
      await Promise.all([this.#stage.wait(voice.length * 130 + 500), this.#talk])
    }
    if (me !== this.#run) return
    this.#say(
      phase === 'choosing' ? SPEECH.wrongHere(this.#hint()) : phase === 'teaching' ? SPEECH.teachMe : SPEECH.findIt,
      'think',
    )
    if (phase !== 'lost') return
    // 見ているだけの子にも、どこが変だったかは伝わるように
    await Promise.all([this.#stage.wait(6000), this.#talk])
    if (me !== this.#run) return
    this.#patch({ reading: { part: 'line', index: question.pon.findIndex((_, index) => differs(question, index)) } })
    this.#speakOnly(SPEECH.maybeHere, 'think')
  }

  /** 英語をもう一度聞く。書いている途中なら、ポンも手を止めて待つ */
  async listenAgain() {
    const { phase, question, written, byChild } = this.#page()
    if (question.form !== 'thinking' || !question.listening) return
    if (['opening', 'growing', 'snack', 'rewriting'].includes(phase) || (byChild && phase === 'writing')) return
    const writing = phase === 'writing'
    if (phase === 'asking') this.hold()
    const me = writing || phase === 'lost' ? this.#begin() : this.#run
    this.#listen(question.listening.english)
    if (!writing) return
    await Promise.all([this.#stage.wait(900), this.#talk])
    if (me === this.#run) await this.#write(written)
  }

  /** ポンをつつく。ふきだしを少しの間だけ入れ替える */
  poke() {
    const { phase, say } = this.#page()
    this.#stage.sound('boing')
    this.#progressTo((progress) => ({ ...progress, pokes: progress.pokes + 1 }), this.#page().look)
    if (!['asking', 'waiting', 'lost', 'ready', 'goodbye'].includes(phase)) return
    const id = ++this.#says
    this.#patch({ say: { id, text: deal(POKE_REPLIES), pose: 'shock' } })
    if (phase === 'goodbye') return
    void this.#stage.wait(1200).then(() => {
      if (this.#state.page?.say.id === id) this.#patch({ say: { ...say, id: ++this.#says } })
    })
  }

  async goodbye() {
    const me = this.#begin()
    this.#stage.music('goodbye')
    this.#patch({ phase: 'goodbye', look: this.#progress().form, grown: null })
    this.#say(deal(LINES.goodbye))
    for (;;) {
      await this.#stage.wait(6500)
      if (me !== this.#run) return
      this.#say(deal(MURMURS), 'stand', { quiet: true })
    }
  }

  // ---- 中で使う物

  #newPage(skill: Skill, right: boolean): Page {
    const course = this.#course()
    const thing = deal(THING_NAMES)
    const made = skill.make(thing)
    const question = right ? makeRight(made) : made
    const { story, priceInYen } =
      question.form === 'column' ? columnStory(question, thing) : { story: question.story, priceInYen: false }
    const page: Page = {
      id: ++this.#pages,
      phase: 'opening',
      skill,
      question,
      story,
      thing,
      priceInYen,
      reason: (question.form === 'thinking' && question.reason) || skill.teaching.reason,
      written: 0,
      mended: null,
      found: null,
      corrected: false,
      choices: [],
      triedChoices: [],
      reasons: [],
      triedReasons: [],
      tension: 0,
      fast: false,
      byChild: false,
      reading: null,
      say: { id: ++this.#says, text: '', pose: 'stand' },
      look: this.#progress().form,
      grown: null,
    }
    return course.grade === 1 ? { ...page, ...inFirstGradeKana({ question, story, reason: page.reason }) } : page
  }

  #oops() {
    const { question, thing, priceInYen } = this.#page()
    return question.form === 'column' ? columnOops(question, thing, priceInYen) : question.oops
  }

  #hint() {
    const { question, found } = this.#page()
    return question.form === 'column' ? columnHint(question, found ?? 0) : question.hint
  }

  #listen(english: string) {
    this.#patch({ reading: { part: 'english', index: 0 } })
    const run = this.#run
    this.#talk = this.#stage.speak(englishSpeech(english))
    void this.#talk.then(() => {
      if (run === this.#run && this.#state.page?.reading?.part === 'english') this.#patch({ reading: null })
    })
  }

  #say(text: string, pose: Pose = 'stand', options: { quiet?: boolean; slow?: boolean } = {}) {
    this.#patch({ reading: null })
    this.#speakOnly(text, pose, options)
  }

  #speakOnly(text: string, pose: Pose, { quiet, slow }: { quiet?: boolean; slow?: boolean } = {}) {
    const said = this.#course().grade === 1 ? forFirstGrade(text) : text
    this.#patch({ say: { id: ++this.#says, text: said, pose } })
    if (pose === 'trip') this.#stage.sound('trip')
    if (pose === 'shock') this.#stage.sound('boing')
    if (quiet) {
      this.#stage.hush()
      this.#talk = Promise.resolve()
    } else this.#talk = this.#stage.speak(said, slow ? { slow } : {})
  }

  /** 声が終わり、決めた時間もたつまで待つ。「はやく」で飛ばせる */
  #rest(ms: number) {
    return Promise.race([
      Promise.all([this.#stage.wait(ms), this.#talk]),
      new Promise<void>((resolve) => {
        this.#hurry = resolve
      }),
    ])
  }

  #begin() {
    return ++this.#run
  }

  #stop() {
    this.#begin()
    this.#stage.hush()
    this.#stage.music('none')
  }

  #course(): Course {
    const { course } = this.#state
    if (!course) throw new Error('コースを開いていない')
    return COURSES[course]
  }

  #progress(): CourseProgress {
    return this.#state.save.courses[this.#course().id]
  }

  /** 記録を変えて保存する。look は、画面に出しておく姿（育つ動きの間は前の姿のまま） */
  #progressTo(change: (progress: CourseProgress) => CourseProgress, look?: Page['look']) {
    const { save } = this.#state
    const { id } = this.#course()
    this.#store({ ...save, courses: { ...save.courses, [id]: change(save.courses[id]) } })
    if (look) this.#patch({ look })
  }

  #store(save: SaveData) {
    this.#set({ save })
    this.#stage.store(save)
  }

  #page(): Page {
    const { page } = this.#state
    if (!page) throw new Error('ページを開いていない')
    return page
  }

  #patch(change: Partial<Page>) {
    // 表紙に戻った後に、待っていた流れが追いついても何もしない
    if (this.#state.page) this.#set({ page: { ...this.#state.page, ...change } })
  }

  #set(change: Partial<State>) {
    this.#state = { ...this.#state, ...change }
    for (const listener of this.#listeners) listener()
  }
}

/** 1年生では習わない漢字を、問題の全部の文でひらがなにする */
function inFirstGradeKana<T extends object>(value: T): T {
  return JSON.parse(forFirstGrade(JSON.stringify(value)))
}
