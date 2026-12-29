/** 絵や印が混ざる文。ふつうの文は string だけでよい。HTML は書かない */
export type Rich = string | readonly RichPart[]

export type RichPart =
  | string
  | { type: 'fraction'; top: number; bottom: number }
  /** 行の頭につける小さな見出し（「いくつ」「色」など） */
  | { type: 'label'; text: string }
  | { type: 'emoji'; char: string }
  | { type: 'swatch'; color: ColorName }
  | { type: 'shape'; shape: ShapeName }
  | { type: 'letter'; char: string }

export type ColorName = 'red' | 'blue' | 'green' | 'yellow' | 'pink' | 'black' | 'white' | 'orange' | 'purple' | 'brown'

export type ShapeName = 'stars' | 'squares' | 'circles' | 'triangles' | 'rectangles' | 'hearts'

/** 矢印の印。from の言葉が、後の行の、同じ名前の to の所で使われる。両方を持つこともある */
export type Anchor = { type: 'anchor'; to?: string; from?: string; parts: readonly RichPart[] }

/** 考えの1行。voice は声に出す文。英語の声で読む所は ‹ › で囲む */
export type Line = {
  text: Rich
  voice: string
  /** text と同じ文に、矢印の印を付けたもの。無ければ矢印はつながない */
  marked?: readonly (RichPart | Anchor)[]
}

/** 問題に添える図。描き方は画面側が決める */
export type Figure =
  | { type: 'clock'; hour: number; minute: number }
  | { type: 'graph'; unit: number; values: readonly number[] }
  | { type: 'cake'; first: number; second: number; pieces: number }
  | { type: 'balls'; radius: number; count: number }
  | { type: 'triangle'; side: number; base: number }
  | { type: 'dots'; groups: readonly number[]; compare: boolean }
  | { type: 'tens'; tens: number; ones: number; added: number }
  | { type: 'queue'; people: number }
  | { type: 'ruler'; start: number; end: number }
  | { type: 'passage'; text: string }

/** 英語を聞く問題だけが持つもの。| は声の切れ目 */
export type Listening = {
  english: string
  /** まちがえた所だけの英語 */
  focus: string
  /** 答えの決め手になる英語 */
  word: string
  /** 始まりに言うこと。何を聞きまちがえたかは言わない */
  opening: string
}

/** 考えを1行ずつ書く問題 */
export type ThinkingQuestion = {
  form: 'thinking'
  /** rows: 1行ずつ ／ sentence: 文を区切って横に並べる ／ equation: 横に並べる式など */
  layout: 'rows' | 'sentence' | 'equation'
  story: string | readonly RichPart[]
  good: readonly Line[]
  pon: readonly Line[]
  /** 段ごとの、行の番号。[[0], [2, 1], [3]] なら2段目に2つ並べる。無ければ1段に1行 */
  arrange?: readonly (readonly number[])[]
  /** 言葉ごとの印は無いが、上の段から次の段へ考えているもの。段と段を矢印でつなぐ */
  chained?: true
  /** ポンがまちがい始めた行 */
  wrongAt: number
  /** その行の4つの選択肢。並べ替えていない。ポンの答えと正しい答えを必ず含む */
  choices: readonly Rich[]
  hint: string
  /** まちがえたままだと起きる、やらかしの結末 */
  oops: string
  /** この問題だけのわけ。無ければ Teaching の reason を使う */
  reason?: string
  figure?: Figure
  listening?: Listening
}

/** 筆算の1けた。右の位から並ぶ */
export type Digit = { digit: number; voice: string; carry: number }

export type Operator = '＋' | '－' | '×'

/** 筆算の問題 */
export type ColumnQuestion = {
  form: 'column'
  operator: Operator
  a: number
  b: number
  answer: number
  good: readonly Digit[]
  pon: readonly Digit[]
}

export type Question = ThinkingQuestion | ColumnQuestion

/** ポンにわけを教える時の、正しいわけ1つと、とぼけたわけ2つ */
export type Teaching = {
  reason: string
  jokes: readonly [Joke, Joke]
  /** 教え終わった時の名前（「くりあがり」など） */
  learned: string
}
export type Joke = { say: string; reply: string }

/** 教えることの1種類。教科を足す時は、これを並べる */
export type Skill = {
  /** 保存データに残る名前。公開後は変えない */
  id: string
  teaching: Teaching
  /** 3学期の単元。ほかを教え終わってから出す */
  late?: boolean
  /** ポンがまちがえている問題を1つ作る。thing は問題に出る品物の名前 */
  make: (thing: string) => Question
}

export type CourseId = '1' | '3' | 'k1' | 'k3' | 'e3'

export type Course = {
  id: CourseId
  subject: 'sansu' | 'kokugo' | 'eigo'
  grade: 1 | 3
  name: string
  description: string
  /** 最初の1つは、初めて遊ぶ時に必ず出る */
  skills: readonly Skill[]
}
