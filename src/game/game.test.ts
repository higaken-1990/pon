import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { CourseId } from '../lessons/types'
import { differs, Game, sameText, sentences, type GameNote, type Page, type Stage } from './game'
import { SPEECH } from './lines'
import { newSaveData, type SaveData } from './save'
import { redrawQuestion } from '../record/read'

beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-12-29T10:00:00') }))
afterEach(() => void vi.useRealTimers())

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms)

function setUp(change: (save: SaveData) => SaveData = (save) => save) {
  const log = {
    spoken: [] as string[],
    sounds: [] as string[],
    combos: [] as unknown[],
    stored: [] as SaveData[],
    music: [] as string[],
    notes: [] as GameNote[],
  }
  const stage: Stage = {
    speak: async (text) => void log.spoken.push(text),
    hush: () => {},
    sound: (name, value) => {
      log.sounds.push(name)
      if (name === 'combo') log.combos.push(value)
    },
    music: (scene, tension) => void log.music.push(scene + (tension ?? '')),
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    now: () => new Date(),
    calm: () => false,
    store: (save) => void log.stored.push(save),
    note: (note) => void log.notes.push(note),
  }
  const game = new Game(change(newSaveData()), stage)
  const page = () => {
    const { page: current } = game.getState()
    if (!current) throw new Error('ページが無い')
    return current
  }
  const until = async (phase: Page['phase']) => {
    for (let i = 0; i < 400 && page().phase !== phase; i++) await pass(500)
    expect(page().phase).toBe(phase)
  }
  return { game, page, until, log }
}

type Play = ReturnType<typeof setUp>

const wrongLine = ({ page }: Play) => page().question.pon.findIndex((_, index) => differs(page().question, index))
const correctChoice = ({ page }: Play) => {
  const { question, found, choices } = page()
  const correct =
    question.form === 'column' ? String(question.good[found ?? 0]?.digit) : question.good[found ?? 0]?.text
  return choices.findIndex((choice) => sameText(choice, correct))
}
const reasonNumber = ({ page }: Play) => page().reasons.findIndex((reason) => reason.reply === null)

/** 1ページを、まちがえずに教える */
async function teachWell(play: Play) {
  const { game, until } = play
  await until('asking')
  const wrong = wrongLine(play)
  if (wrong < 0) game.approve()
  else {
    game.circle(wrong)
    game.choose(correctChoice(play))
    void game.teach(reasonNumber(play))
  }
  await until('praise')
  void game.flower()
  await pass(100)
}

const progressOf = ({ game }: Play, course: CourseId) => game.getState().save.courses[course]

describe('まちがいを見つけて教える', () => {
  test('結末を見せ、1行ずつ書き、あってるか聞く', async () => {
    const play = setUp()
    play.game.open('1')
    expect(play.page()).toMatchObject({ phase: 'opening', written: 0, say: { pose: 'trip' } })
    expect(play.page().skill.id).toBe('tasu')
    await play.until('writing')
    const { question } = play.page()
    expect(play.page().written).toBe(1)
    await play.until('asking')
    expect(play.page().written).toBe(question.pon.length)
    for (const line of question.pon) expect(play.log.spoken).toContain(line.voice)
  })

  test('囲む、選ぶ、わけを教える、書き直す、はなまる', async () => {
    const play = setUp()
    const { game, page, until, log } = play
    game.open('1')
    await until('asking')
    game.circle(0)
    expect(page().phase).toBe('waiting')
    expect(page().found).toBeNull()

    game.circle(2)
    expect(page()).toMatchObject({ phase: 'choosing', found: 2 })
    expect(page().choices).toHaveLength(3)
    expect(page().choices).not.toContainEqual(page().question.form === 'thinking' ? page().question.pon[2] : null)

    const right = correctChoice(play)
    game.choose((right + 1) % 3)
    // 同じ答えをもう一度押しても、2度は数えない
    game.choose((right + 1) % 3)
    expect(page()).toMatchObject({ phase: 'choosing', triedChoices: [(right + 1) % 3] })
    // 選んでいる間に「まって！」は効かない
    game.hold()
    expect(page().phase).toBe('choosing')
    game.choose(right)
    expect(page()).toMatchObject({ phase: 'teaching', corrected: true })

    const truth = reasonNumber(play)
    void game.teach((truth + 1) % 3)
    expect(page()).toMatchObject({ phase: 'teaching', triedReasons: [(truth + 1) % 3] })
    expect(progressOf(play, '1').known).toEqual([])
    void game.teach(truth)
    expect(page().phase).toBe('rewriting')
    expect(progressOf(play, '1').known).toEqual(['tasu'])
    await until('praise')
    expect(page().mended).toBe(3)
    expect(progressOf(play, '1')).toMatchObject({ helped: 1, growth: 1 })
    const { log: homework } = game.getState().save
    expect(homework?.entries).toHaveLength(1)
    expect(homework?.entries[0]).toMatchObject({ k: 'tasu', c: '1', r: 1, v: { thing: page().thing } })
    expect(log.stored.at(-1)).toBe(game.getState().save)

    void game.flower()
    await until('ready')
    void game.next()
    expect(page().id).toBe(2)
    expect(page().phase).toBe('opening')
  })

  test('1回で教えたら、考えなおした印は付かない', async () => {
    const play = setUp()
    play.game.open('1')
    await teachWell(play)
    expect(play.game.getState().save.log?.entries[0]).toMatchObject({ r: 0 })
  })

  test('書いている途中で止められる。まだ書いていない行は囲めない', async () => {
    const play = setUp()
    const { game, page, until } = play
    game.open('1')
    await until('writing')
    game.circle(2)
    expect(page().phase).toBe('writing')
    while (page().written < 3) await pass(200)
    game.circle(2)
    expect(page().phase).toBe('choosing')
    expect(progressOf(play, '1').earlyStops).toBe(1)
    await pass(60_000)
    expect(page().phase).toBe('choosing')
  })

  test('後ろの行もまちがっていれば、もっと上だと教える', async () => {
    const play = setUp()
    const { game, page, until } = play
    game.open('1')
    await until('asking')
    while (page().skill.id !== 'chigai') {
      void game.next()
      await until('asking')
    }
    game.circle(2)
    expect(page().phase).toBe('waiting')
    expect(page().say.text).toContain('もっと 上から')
  })
})

describe('考えなおした印', () => {
  test('書いている途中に、合っている行を触っただけなら付かない', async () => {
    const play = setUp()
    play.game.open('1')
    await play.until('writing')
    play.game.circle(0)
    expect(play.page().phase).toBe('writing')
    await teachWell(play)
    expect(play.game.getState().save.log?.entries[0]).toMatchObject({ r: 0 })
  })

  test('「ぜんぶ あってる」と言って、やらかしてから教えたら付く', async () => {
    const play = setUp()
    const { game, until } = play
    game.open('1')
    await until('asking')
    game.approve()
    await until('lost')
    game.circle(wrongLine(play))
    game.choose(correctChoice(play))
    void game.teach(reasonNumber(play))
    await until('praise')
    expect(game.getState().save.log?.entries[0]).toMatchObject({ r: 1 })
  })
})

test('続けて教えると、音が1つずつ高くなる', async () => {
  const play = setUp()
  play.game.open('1')
  for (let time = 0; time < 3; time++) {
    await teachWell(play)
    if (time < 2) void play.game.next()
  }
  expect(play.log.combos).toEqual([1, 2, 3])
})

test('書き直す時、変わらない行は読み直さない', async () => {
  const play = setUp()
  const { game, page, until, log } = play
  const unchangedAfter = () =>
    page().question.pon.filter((_, index) => index > wrongLine(play) && !differs(page().question, index))
  game.open('k1')
  while (wrongLine(play) < 0 || unchangedAfter().length === 0) void game.next()
  const [unchanged] = unchangedAfter()
  await until('asking')
  game.circle(wrongLine(play))
  game.choose(correctChoice(play))
  log.spoken.length = 0
  void game.teach(reasonNumber(play))
  await until('praise')
  expect(log.spoken).toContain(page().question.good[wrongLine(play)]?.voice)
  expect(log.spoken).not.toContain(unchanged?.voice)
})

test('はなまるやおやつは、その場面でなければ何も起きない', async () => {
  const play = setUp()
  play.game.open('1')
  await play.until('asking')
  await play.game.flower()
  await play.game.giveSnack('fish')
  expect(play.page().phase).toBe('asking')
  expect(progressOf(play, '1').form).toBe('chibi')
})

describe('ゆっくり読む', () => {
  test('聞かれている間に読むと、ポンは答えを出さずに待つ', async () => {
    const play = setUp()
    play.game.open('1')
    await play.until('asking')
    void play.game.reread()
    expect(play.page().phase).toBe('waiting')
    await pass(120_000)
    expect(play.page()).toMatchObject({ phase: 'waiting', reading: null })
    // 自分で見つけようとしている間は、答えの場所を言わない
    expect(play.page().say.text).not.toContain('もしかして')
  })
})

test('さいしょからにすると、そのコースだけが最初に戻る', () => {
  const grown = { ...newSaveData().courses['1'], helped: 9, form: 'megane' as const }
  const play = setUp((save) => ({ ...save, courses: { ...save.courses, '1': grown, '3': grown } }))
  play.game.startOver('1')
  expect(progressOf(play, '1')).toEqual(newSaveData().courses['1'])
  expect(progressOf(play, '3')).toEqual(grown)
  expect(play.log.stored).toHaveLength(1)
})

describe('見ているだけの時', () => {
  test('3段階で急かした後、まちがえたまま出し、ゆっくり読み直して、へんな所を示す', async () => {
    const play = setUp()
    const { game, page, until, log } = play
    game.open('1')
    await until('asking')
    expect(page().tension).toBe(0)
    await pass(4600)
    expect(page().tension).toBe(1)
    await pass(4600)
    expect(page().tension).toBe(2)
    await until('lost')
    expect(log.music).toEqual(expect.arrayContaining(['asking0', 'asking1', 'asking2']))
    await pass(60_000)
    expect(page().say.text).toContain('もしかして')
    expect(page().reading).toEqual({ part: 'line', index: 2 })
    // そこから教えても、助けた数に入る
    game.circle(2)
    game.choose(correctChoice(play))
    void game.teach(reasonNumber(play))
    await until('praise')
    expect(progressOf(play, '1').helped).toBe(1)
  })

  test('「まって！」で、いつまでも待つ', async () => {
    const play = setUp()
    play.game.open('1')
    await play.until('asking')
    play.game.hold()
    await pass(120_000)
    expect(play.page().phase).toBe('waiting')
  })

  test('正しい問題を見ていただけなら、数えず、はなまるも求めない', async () => {
    const play = setUp((save) => ({
      ...save,
      courses: { ...save.courses, '1': { ...save.courses['1'], known: ['tasu', 'hiku'] } },
    }))
    const { game, page, until } = play
    game.open('1')
    for (let i = 0; i < 200; i++) {
      if (page().phase === 'opening' && wrongLine(play) < 0) break
      void game.next()
    }
    expect(wrongLine(play)).toBe(-1)
    await until('ready')
    expect(progressOf(play, '1').helped).toBe(0)
    expect(game.getState().save.log).toBeUndefined()
  })
})

test('まちがいがあるのに「ぜんぶ あってる」と言うと、やらかしになる', async () => {
  const play = setUp()
  play.game.open('1')
  await play.until('asking')
  play.game.approve()
  expect(play.page().phase).toBe('lost')
  expect(play.log.sounds).toContain('oops')
  expect(progressOf(play, '1').helped).toBe(0)
})

test('「はやく」で、待たずに書き終える', async () => {
  const play = setUp()
  play.game.open('1')
  await play.until('writing')
  play.game.hurry()
  await pass(260 * 3 + 50)
  expect(play.page().phase).toBe('asking')
})

describe('育つ', () => {
  const near = (growth: number, form: 'chibi' | 'megane' | 'hakase' | 'maho') => (save: SaveData) => ({
    ...save,
    courses: { ...save.courses, '1': { ...save.courses['1'], growth, helped: growth, form } },
  })

  test('はなまるの後に、姿がかわる', async () => {
    const play = setUp(near(1, 'chibi'))
    play.game.open('1')
    await teachWell(play)
    expect(play.page().phase).toBe('growing')
    await play.until('ready')
    expect(play.page()).toMatchObject({ look: 'megane', grown: { name: 'めがねポン' } })
    expect(progressOf(play, '1')).toMatchObject({ form: 'megane', met: ['chibi', 'megane'] })
  })

  test('2段目は、おやつで分かれる', async () => {
    const play = setUp(near(7, 'megane'))
    play.game.open('1')
    await teachWell(play)
    await play.until('snack')
    void play.game.giveSnack('takoyaki')
    expect(play.page().phase).toBe('growing')
    await play.until('ready')
    expect(play.page().look).toBe('tencho')
  })

  test('さいごの姿になったら、たまごからもう一度。まだなら何もしない', async () => {
    const early = setUp()
    early.game.open('1')
    await early.game.newEgg()
    expect(early.page().phase).toBe('opening')

    const play = setUp(near(20, 'maho'))
    play.game.open('1')
    await teachWell(play)
    void play.game.newEgg()
    expect(play.page().look).toBe('egg')
    await play.until('ready')
    expect(play.page().look).toBe('chibi')
    expect(progressOf(play, '1').growth).toBe(0)
  })
})

test('英語は、聞いてから書く。書いている途中で聞き直すと、ポンも待って、続きから書く', async () => {
  const play = setUp()
  const { game, page, until, log } = play
  game.open('e3')
  await until('writing')
  const { question } = page()
  if (question.form !== 'thinking' || !question.listening) throw new Error('英語の問題でない')
  const english = question.listening.english
    .split('|')
    .map((sentence) => `‹${sentence}›`)
    .join(' ')
  expect(log.spoken).toContain(english)
  expect(page().reading).toBeNull()
  void game.listenAgain()
  expect(page()).toMatchObject({ written: 1, reading: { part: 'english' } })
  await until('asking')
  expect(page().written).toBe(question.pon.length)
})

test('つつくと、ふきだしが少しの間だけ入れ替わる', async () => {
  const play = setUp()
  play.game.open('1')
  await play.until('asking')
  play.game.hold()
  const before = play.page().say.text
  play.game.poke()
  expect(play.page().say.text).not.toBe(before)
  await pass(1300)
  expect(play.page().say.text).toBe(before)
  expect(progressOf(play, '1').pokes).toBe(1)
})

test('表紙に戻った後は、待っていた流れが何もしない', async () => {
  const play = setUp()
  play.game.open('1')
  await pass(1000)
  play.game.close()
  const spoken = play.log.spoken.length
  await pass(60_000)
  expect(play.game.getState()).toMatchObject({ course: null, page: null })
  expect(play.log.spoken).toHaveLength(spoken)
})

test('おわったら、ひとりごとを言いつづける。次のページへ行くとやめる', async () => {
  const play = setUp()
  play.game.open('1')
  void play.game.goodbye()
  const first = play.page().say.text
  await pass(6600)
  expect(play.page().say.text).not.toBe(first)
  void play.game.next()
  await pass(6600)
  expect(play.page().phase).not.toBe('goodbye')
})

test('1年生のコースでは、習わない漢字がひらがなになる', async () => {
  const play = setUp()
  play.game.open('1')
  for (let i = 0; i < 30; i++) {
    const { question, story, reason, say } = play.page()
    expect(JSON.stringify([question, story, reason, say])).not.toMatch(/[数方行顔考者]/)
    void play.game.next()
  }
})

test.each<CourseId>(['1', '3', 'k1', 'k3', 'e3'])('コース %s を25ページ、止まらずに教えられる', async (course) => {
  const play = setUp()
  play.game.open(course)
  for (let i = 1; i <= 25; i++) {
    await teachWell(play)
    if (play.page().phase === 'growing' || play.page().phase === 'snack') {
      for (let j = 0; j < 60 && !['snack', 'ready'].includes(play.page().phase); j++) await pass(500)
      if (play.page().phase === 'snack') void play.game.giveSnack('fish')
      await play.until('ready')
    }
    expect(progressOf(play, course).helped).toBe(i)
    void play.game.next()
  }
  expect(progressOf(play, course).known.length).toBeGreaterThan(5)
})

test('文の切れ目で分ける', () => {
  expect(sentences('あめだ。「はい。」と いう？ うん')).toEqual(['あめだ。', '「はい。」', 'と いう？ ', 'うん'])
})

describe('ログ', () => {
  test('した事と場面を、起きた順に書きとめる。ポンが自分でした事は、押したことにしない', async () => {
    const play = setUp()
    const { game, page, until, log } = play
    game.open('1')
    await until('asking')
    game.hold()
    game.hold()
    const wrong = wrongLine(play)
    const fine = page().question.pon.findIndex((_, index) => index !== wrong)
    game.circle(fine)
    game.circle(wrong)
    const correct = correctChoice(play)
    const other = correct === 0 ? 1 : 0
    const picked = page().choices[other]
    game.choose(other)
    game.choose(correct)
    void game.teach(page().reasons.findIndex(({ say }) => say === page().skill.teaching.jokes[1].say))
    void game.teach(reasonNumber(play))
    await until('praise')
    game.tooSmall()
    void game.flower()
    await pass(100)
    game.close()
    const [first] = log.notes
    if (first?.what !== 'question') throw new Error('問題から始まらない')
    expect(first).toMatchObject({ course: '1', right: false })
    const asked = redrawQuestion(first)?.question
    if (asked?.form !== 'thinking') throw new Error('同じ問題を作り直せない')
    expect(log.notes.slice(1)).toEqual([
      { what: 'phase', phase: 'opening' },
      { what: 'phase', phase: 'writing' },
      { what: 'phase', phase: 'asking' },
      { what: 'press', button: 'hold' },
      { what: 'phase', phase: 'waiting' },
      { what: 'circle', line: fine, right: false },
      { what: 'circle', line: wrong, right: true },
      { what: 'phase', phase: 'choosing' },
      { what: 'choose', choice: asked.choices.findIndex((choice) => sameText(choice, picked)), right: false },
      { what: 'choose', choice: asked.choices.findIndex((c) => sameText(c, asked.good[wrong]?.text)), right: true },
      { what: 'phase', phase: 'teaching' },
      { what: 'teach', joke: 1 },
      { what: 'teach', joke: -1 },
      { what: 'phase', phase: 'rewriting' },
      { what: 'phase', phase: 'praise' },
      { what: 'press', button: 'smallFlower' },
      { what: 'press', button: 'flower' },
      { what: 'phase', phase: 'ready' },
      { what: 'press', button: 'close' },
    ])
  })
  test('見ているだけなら、押した物は1つも残らない', async () => {
    const { game, until, log } = setUp()
    game.open('1')
    await until('lost')
    await pass(30_000)
    expect(log.notes.filter(({ what }) => what === 'press' || what === 'circle')).toEqual([])
  })
  test('「ゆっくり読む」は1回。その中でポンを止めた分は数えない', async () => {
    const { game, until, log } = setUp()
    game.open('1')
    await until('asking')
    void game.reread()
    await pass(1000)
    expect(log.notes.slice(-2)).toEqual([
      { what: 'press', button: 'reread' },
      { what: 'phase', phase: 'waiting' },
    ])
  })
  test('待たせずに、いきなりちがう所を囲んでも、「まって！」を押したことにはしない', async () => {
    const play = setUp()
    const { game, page, until, log } = play
    game.open('1')
    await until('asking')
    const wrong = wrongLine(play)
    game.circle(page().question.pon.findIndex((_, index) => index !== wrong))
    expect(log.notes.filter(({ what }) => what === 'press')).toEqual([])
    expect(page().phase).toBe('waiting')
  })
})

describe('「わかりにくい」', () => {
  test('1問に1回だけ伝える。ポンは答えを出さずに待ち、お礼の後に元のせりふへ戻る', async () => {
    const { game, page, until, log } = setUp()
    game.open('1')
    await until('writing')
    game.unclear()
    expect(page().toldUnclear, '書き終わるまでは、まだ伝えられない').toBe(false)
    await until('asking')
    const { text } = page().say
    game.unclear()
    game.unclear()
    expect(page()).toMatchObject({ phase: 'waiting', toldUnclear: true, say: { text: SPEECH.toldUnclear } })
    await pass(60_000)
    expect(page()).toMatchObject({ phase: 'waiting', say: { text } })
    expect(log.notes.filter(({ what }) => what === 'press')).toEqual([{ what: 'press', button: 'unclear' }])
  })
  test('答えを選ぶ所で押しても、場面も選んだ物もそのまま。次の問題では、また伝えられる', async () => {
    const play = setUp()
    const { game, page, until } = play
    game.open('1')
    await until('asking')
    game.circle(wrongLine(play))
    game.unclear()
    expect(page()).toMatchObject({ phase: 'choosing', toldUnclear: true })
    game.choose(correctChoice(play))
    void game.teach(reasonNumber(play))
    await until('praise')
    void game.flower()
    await pass(5000)
    void game.next()
    expect(page().toldUnclear).toBe(false)
  })
})
