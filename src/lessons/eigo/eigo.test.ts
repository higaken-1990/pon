import { strict as assert } from 'node:assert'
import { describe, expect, test } from 'vitest'
import { expectSameAsOld, expectSameTeaching, oldGame } from '../../../test/old'
import { seeded } from '../../../test/seeded'
import { LINES } from '../../game/lines'
import { expectFits, expectKnownKanji, expectSpeakable } from '../../../test/rules'
import type { Line, Rich, RichPart, Skill, ThinkingQuestion } from '../types'
import { eigo3 } from './index'

// 対訳と音の数は、作る側の表を使わず、ここに別に書いて読み直す
const JAPANESE = new Map(
  Object.entries({
    apples: 'りんご',
    strawberries: 'いちご',
    tomatoes: 'トマト',
    potatoes: 'じゃがいも',
    bananas: 'バナナ',
    lemons: 'レモン',
    melons: 'メロン',
    peaches: 'もも',
    oranges: 'オレンジ',
    onions: 'たまねぎ',
    carrots: 'にんじん',
    red: '赤',
    blue: '青',
    green: 'みどり',
    yellow: '黄色',
    pink: 'ピンク',
    black: '黒',
    white: '白',
    orange: 'オレンジ色',
    purple: 'むらさき',
    brown: '茶色',
    soccer: 'サッカー',
    baseball: '野球',
    basketball: 'バスケットボール',
    volleyball: 'バレーボール',
    tennis: 'テニス',
    swimming: '水泳',
    Emma: 'エマさん',
    Anna: 'アンナさん',
    Ben: 'ベンさん',
    Jen: 'ジェンさん',
    Lucy: 'ルーシーさん',
    Lily: 'リリーさん',
    happy: 'うれしい',
    hungry: 'おなかがすいた',
    sleepy: 'ねむい',
    sad: 'かなしい',
    tired: 'つかれた',
    head: '頭',
    eyes: '目',
    ears: '耳',
    nose: '鼻',
    mouth: '口',
    shoulders: 'かた',
    knees: 'ひざ',
    toes: 'つま先',
    stars: '星',
    squares: '正方形',
    circles: '丸',
    triangles: '三角',
    rectangles: '長方形',
    hearts: 'ハート',
    fruit: 'くだもの',
    animal: '動物',
    vegetable: '野さい',
    small: '小さい',
    big: '大きい',
    long: '長い',
    round: '丸い',
  }),
)
const NUMBERS = (
  'one two three four five six seven eight nine ten ' +
  'eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'
).split(' ')
const SYLLABLES = new Map(
  Object.entries({
    milk: 1,
    cake: 1,
    ball: 1,
    dog: 1,
    lemon: 2,
    melon: 2,
    salad: 2,
    panda: 2,
    apple: 2,
    soccer: 2,
    hamburger: 3,
    strawberry: 3,
    banana: 3,
    tomato: 3,
  }),
)

const translate = (word: string | undefined) => {
  const japanese = JAPANESE.get(word ?? '')
  assert(japanese, `対訳が無い ${word}`)
  return japanese
}
const count = (word: string | undefined) => {
  const index = NUMBERS.indexOf((word ?? '').toLowerCase())
  assert(index >= 0, `数でない ${word}`)
  return `${index + 1}こ`
}
/** 文の形に当てはめて、かっこの中の言葉を取り出す */
const words = (english: string, pattern: RegExp) => {
  const found = english.match(pattern)
  assert(found, `思っていない形の英文: ${english}`)
  return found.slice(1)
}
const withoutLast = (english: string, last: string) => {
  const sentences = english.split('|')
  assert.equal(sentences.pop(), last)
  return sentences
}
const clue = (sentence: string) => {
  const long = sentence.match(/^It has (?:a )?long (nose|ears)\.$/)
  if (long) return translate(long[1])
  if (sentence === "It's black and white.") return '黒と白'
  return translate(words(sentence, /^It's (?:an? )?(\w+)\.$/)[0])
}

type Kind = {
  /** 流れる英文だけから、正しいメモを作る */
  read: (english: string) => string[]
  /** まちがえる行の数。どの行もまちがいにならないと、聞かなくても当たる */
  rows: number
}
const KINDS: Record<string, Kind> = {
  enKazu: {
    rows: 2,
    read: (english) => {
      const [number, food] = words(english, /^(\w+) (\w+), please\.$/)
      return [count(number), translate(food)]
    },
  },
  enSuki: { rows: 2, read: (english) => words(english, /^I like (\w+)\.\|I like (\w+)\.$/).map(translate) },
  enKirai: {
    rows: 2,
    read: (english) =>
      english.split('|').map((sentence) => {
        const [not, food] = words(sentence, /^I (don't )?like (\w+)\.$/)
        return (not ? '❌' : '⭕') + translate(food)
      }),
  },
  enKibun: { rows: 2, read: (english) => words(english, /^Hello!\|I'm (\w+)\.\|I'm (\w+)\.$/).map(translate) },
  enAbc: { rows: 3, read: (english) => withoutLast(english, 'Please.') },
  enKatachi: {
    rows: 3,
    read: (english) => {
      const [number, color, shape] = words(english, /^(\w+) (\w+) (\w+), please\.$/)
      return [count(number), translate(color), translate(shape)]
    },
  },
  enNazo: { rows: 2, read: (english) => withoutLast(english, "What's this?").map(clue) },
  enKarada: {
    rows: 2,
    read: (english) => english.split('|').map((sentence) => translate(words(sentence, /^Touch your (\w+)\.$/)[0])),
  },
  enHaku: {
    rows: 3,
    read: (english) =>
      english.split('|').map((word) => {
        const syllables = SYLLABLES.get(word)
        assert(syllables, `音の数が無い ${word}`)
        return `${syllables}回`
      }),
  },
}

/** メモに書いた言葉だけ。見出しと絵と空白は除く */
const written = (rich: Rich) => {
  const parts: readonly RichPart[] = typeof rich === 'string' ? [rich] : rich
  return parts
    .map((part) => {
      if (typeof part === 'string') return part
      return part.type === 'letter' ? part.char : ''
    })
    .join('')
    .replace(/[👏 ]/gu, '')
}

const make = (skill: Skill, seed: number) => {
  const question = seeded(seed, () => skill.make('ドーナツ'))
  assert(question.form === 'thinking')
  const { listening, reason } = question
  assert(listening && reason)
  return { ...question, listening, reason }
}
const at = (lines: readonly Line[], index: number) => {
  const line = lines[index]
  assert(line)
  return line
}
const key = (rich: Rich) => JSON.stringify(rich)
const differing = ({ good, pon }: ThinkingQuestion) =>
  good.flatMap((line, index) => (key(line.text) === key(at(pon, index).text) ? [] : [index]))

test('コースの中身と順番が前の版と同じ', () => {
  expect([eigo3.id, eigo3.subject, eigo3.grade]).toEqual(['e3', 'eigo', 3])
  expect(eigo3.skills.map((skill) => skill.id)).toEqual(
    Object.keys(oldGame.TEACH).filter((id) => oldGame.TEACH[id].g === 'e3'),
  )
  expect(Object.keys(KINDS)).toEqual(eigo3.skills.map((skill) => skill.id))
})

describe.each(eigo3.skills)('$id', (skill) => {
  const kind = KINDS[skill.id]
  assert(kind, `読み方が無い ${skill.id}`)

  test('同じ種なら前の版と同じ問題', () => {
    expectSameAsOld(skill, 2000)
    expectSameTeaching(skill)
  })

  test('聞いた英語どおりのメモが正しく、ポンは1か所で聞きまちがえる', () => {
    const wrongRows = new Set<number>()
    const sentences = new Set<string>()
    for (let seed = 0; seed < 20000; seed++) {
      const question = make(skill, seed)
      const { good, pon, wrongAt, choices, listening } = question
      const message = `${skill.id} 種${seed}`
      wrongRows.add(wrongAt)
      sentences.add(listening.english)
      const memo = good.map((line) => written(line.text))
      // なぞなぞの最後の行は答えで、英語では言わない
      assert.deepEqual(skill.id === 'enNazo' ? memo.slice(0, -1) : memo, kind.read(listening.english), message)
      assert.equal(good.length, pon.length, message)
      // なぞなぞは、ヒントがちがうと最後の答えも変わる
      assert.deepEqual(differing(question), skill.id === 'enNazo' ? [wrongAt, good.length - 1] : [wrongAt], message)
      const keys = choices.map(key)
      assert.equal(keys.length, 4, message)
      assert.equal(new Set(keys).size, 4, message)
      assert(keys.includes(key(at(good, wrongAt).text)), message)
      assert(keys.includes(key(at(pon, wrongAt).text)), message)
      assert.equal(new Set(good.map((line) => key(line.text))).size, good.length, message)
      assert(listening.opening, message)
      assert(!listening.opening.includes(at(pon, wrongAt).voice), `始まりの言葉で答えが分かる ${message}`)
      assert(!listening.opening.includes(at(good, wrongAt).voice), `始まりの言葉で答えが分かる ${message}`)
      assert(listening.english.includes(listening.focus), message)
      assert(listening.focus.toLowerCase().includes(listening.word.toLowerCase()), message)
      assert(!/undefined|NaN/.test(JSON.stringify(question)), message)
    }
    expect(wrongRows.size).toBe(kind.rows)
    expect(sentences.size).toBeGreaterThanOrEqual(8)
  })

  test('子どもに見せる文の決まりを守る', () => {
    const lines = [...LINES.excuse, ...LINES.help]
    for (let seed = 0; seed < 2000; seed++) {
      const question = make(skill, seed)
      const { story, good, pon, choices, hint, oops, reason, listening } = question
      const all = [...good, ...pon]
      assert(typeof story === 'string')
      const spoken = [listening.opening, oops, hint, reason, story, ...all.map((line) => line.voice)]
      // 英語は声の印の外に出さない。日本語の声が英語を読んでしまう
      spoken.forEach(expectSpeakable)
      for (const text of spoken) assert.equal(text.split('‹').length, text.split('›').length, text)
      const sentences = story.match(/[^。？]+[。？]*/g)
      assert.equal(sentences?.join(''), story)
      ;[...spoken, ...choices, ...all.map((line) => line.text)].forEach((text) => expectKnownKanji(text, 3))

      choices.forEach((choice) => expectFits('選択肢', choice))
      expectFits('わけ', reason)
      expectFits('せりふ', `いっしょに 言って みよう！ ${listening.focus}`)
      expectFits('せりふ', `それか！ ${listening.word}！ なんで そうなるの？ わけを おしえて、せんせい！`)
      expectFits('せりふ', `うーん、ちがうかも。 ${hint}`)
      lines.forEach((line) => expectFits('せりふ', `${oops} ${line}`))
      expectFits('問題', story)
      all.forEach((line) => expectFits('考え', line.text))
    }
  })

  test('教える言葉の決まりを守る', () => {
    const { reason, jokes, learned } = skill.teaching
    for (const text of [reason, learned, ...jokes.flatMap((joke) => [joke.say, joke.reply])]) {
      expectSpeakable(text)
      expectKnownKanji(text, 3)
    }
    for (const text of [reason, ...jokes.map((joke) => joke.say)]) expectFits('わけ', text)
    for (const joke of jokes) expectFits('せりふ', joke.reply)
  })
})
