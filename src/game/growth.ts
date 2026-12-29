// 育ち方。最初は遊び方、次はおやつで分かれ、最後は1つずつ先がある。
// 正しく答えた割合では分けない（苦手な子だけ見劣りしないように）

/** 保存データに残る姿の名前。公開後は変えない。並びは図鑑の順 */
export const FORM_IDS = [
  'chibi',
  'megane',
  'hachi',
  'hoppe',
  'hakase',
  'tencho',
  'ninja',
  'kaizoku',
  'idol',
  'yude',
  'maho',
  'osama',
  'lion',
  'kraken',
  'niji',
  'taiyo',
  'yurukawa',
  'dekakawa',
  'uchu',
] as const

export type FormId = (typeof FORM_IDS)[number]

export type Form = {
  level: 0 | 1 | 2 | 3
  /** 前の姿 */
  from?: FormId
  name: string
  /** 図鑑のヒント */
  how?: string
  /** 育った時のせりふ */
  line?: string
  /** 6しゅるいに数えない、かくれた姿 */
  hidden?: true
}

export const FORMS: Readonly<Record<FormId, Form>> = {
  chibi: { level: 0, name: 'ちびポン' },
  megane: {
    level: 1,
    from: 'chibi',
    name: 'めがねポン',
    how: 'じっくり 見る',
    line: 'じっくり 見てくれたから、かしこく なった！',
  },
  hachi: {
    level: 1,
    from: 'chibi',
    name: 'はちまきポン',
    how: 'かいている とちゅうで とめる',
    line: 'すぐに とめてくれたから、びっくりして 立っちゃった！',
  },
  hoppe: {
    level: 1,
    from: 'chibi',
    name: 'ほっぺポン',
    how: 'いっぱい つつく',
    line: 'いっぱい つついたから、ほっぺが のびた！',
  },
  hakase: { level: 2, from: 'megane', name: 'はかせポン', line: 'さかなを たべて、あたまが よく なった！' },
  tencho: { level: 2, from: 'megane', name: 'てんちょうポン', line: 'たこやきを たべて、ひげが はえた！' },
  ninja: { level: 2, from: 'hachi', name: 'にんじゃポン', line: 'さかなを たべて、しのびあしに なった！' },
  kaizoku: { level: 2, from: 'hachi', name: 'かいぞくポン', line: 'たこやきを たべて、うみに でたく なった！' },
  idol: { level: 2, from: 'hoppe', name: 'アイドルポン', line: 'さかなを たべて、キラキラに なった！' },
  yude: { level: 2, from: 'hoppe', name: 'おふろポン', line: 'たこやきを たべて、ぽっかぽかに なった！' },
  maho: { level: 3, from: 'hakase', name: 'まほうつかいポン', line: 'まほうが つかえるように なった！' },
  osama: { level: 3, from: 'tencho', name: 'おうさまポン', line: 'おみせの おうさまに なった！' },
  lion: { level: 3, from: 'ninja', name: 'ライオンポン', line: 'ライオンの きぐるみに きがえた！ ガオーッ！' },
  kraken: { level: 3, from: 'kaizoku', name: 'サメポン', line: 'サメの きぐるみに きがえた！ うみの ぬしだ！' },
  niji: { level: 3, from: 'idol', name: 'にじいろポン', line: 'そらを とべるように なった！' },
  taiyo: { level: 3, from: 'yude', name: 'たいようポン', line: 'まちじゅうを あっためるよ！' },
  // はやりの かわいい キャラクターに 便乗する きぐるみ。実在の キャラクターの 名前・色・形は まねない
  yurukawa: {
    level: 2,
    hidden: true,
    name: 'ゆるかわポン',
    how: 'おやつより きぐるみを えらぶ',
    line: 'はやりの かわいい きぐるみに きがえた！ こどもに もてもての はず！',
  },
  dekakawa: {
    level: 3,
    hidden: true,
    from: 'yurukawa',
    name: 'でかかわポン',
    line: 'ふくらみすぎた！ ふうせんで、こどもが いっぱい あつまった！',
  },
  uchu: { level: 3, hidden: true, name: 'うちゅうポン', line: 'ほしから やってきた！' },
}

export const isFormId = (value: unknown): value is FormId => FORM_IDS.some((id) => id === value)

/** 次の段へ進むのに要る、助けた回数。添字は今の段 */
const GROWTH_NEEDS: readonly number[] = [2, 8, 15]

/** これが全部そろうと、次のたまごから、うちゅうポンが生まれる */
export const FINAL_FORMS: readonly FormId[] = FORM_IDS.filter((id) => FORMS[id].level === 3 && !FORMS[id].hidden)

export const childForms = (form: FormId) => FORM_IDS.filter((id) => FORMS[id].from === form)

/** 1つのコースで育っているポンの記録 */
export type CourseProgress = {
  /** 教え終わった種類 */
  readonly known: readonly string[]
  /** 子どもが自分で決めて助けた回数の合計 */
  readonly helped: number
  /** 今のポンが育つために数える回数。たまごに戻ると 0 から */
  readonly growth: number
  /** ポンが書いている途中で止めた回数 */
  readonly earlyStops: number
  readonly pokes: number
  readonly form: FormId
  /** 図鑑に載った姿 */
  readonly met: readonly FormId[]
}

export const newProgress = (): CourseProgress => ({
  known: [],
  helped: 0,
  growth: 0,
  earlyStops: 0,
  pokes: 0,
  form: 'chibi',
  met: ['chibi'],
})

/** 1問が終わった時。見ていただけ（自分で決めていない）なら数えない */
export const countHelp = (progress: CourseProgress, byChild: boolean): CourseProgress =>
  byChild ? { ...progress, helped: progress.helped + 1, growth: progress.growth + 1 } : progress

export type NextGrowth = { type: 'none' } | { type: 'grow'; form: FormId } | { type: 'chooseSnack' }

/** countHelp のあとで呼ぶ。今このポンが育つかどうか */
export function nextGrowth(progress: CourseProgress, byChild: boolean): NextGrowth {
  const { level } = FORMS[progress.form]
  const need = GROWTH_NEEDS[level]
  if (!byChild || need === undefined || progress.growth < need) return { type: 'none' }
  if (level === 1) return { type: 'chooseSnack' }
  if (level === 0) {
    // 最初の分かれ道は遊び方で決まる。つつくほうを、途中で止めるより先に見る
    const form = progress.pokes > 4 ? 'hoppe' : progress.earlyStops > 0 ? 'hachi' : 'megane'
    return { type: 'grow', form }
  }
  const [child] = childForms(progress.form)
  return child ? { type: 'grow', form: child } : { type: 'none' }
}

export type Snack = 'fish' | 'takoyaki' | 'costume'

/** おやつを選んだ先。きぐるみは、どの姿からでも ゆるかわポンになる */
export function formAfterSnack(form: FormId, snack: Snack): FormId {
  if (snack === 'costume') return 'yurukawa'
  const child = childForms(form)[snack === 'fish' ? 0 : 1]
  if (!child) throw new Error(`おやつで育つ姿ではない: ${form}`)
  return child
}

export const changeForm = (progress: CourseProgress, form: FormId): CourseProgress => ({
  ...progress,
  form,
  met: progress.met.includes(form) ? progress.met : [...progress.met, form],
})

/** さいごまで育ったら、たまごからもう一度 */
export const canHatchEgg = (progress: CourseProgress) => FORMS[progress.form].level === 3

export function hatchEgg(progress: CourseProgress): CourseProgress {
  const space = FINAL_FORMS.every((form) => progress.met.includes(form)) && !progress.met.includes('uchu')
  // うちゅうポンは さいごの段なので、ゲージも満ちた所から始める
  const growth = space ? (GROWTH_NEEDS.at(-1) ?? 0) : 0
  return { ...changeForm(progress, space ? 'uchu' : 'chibi'), growth, earlyStops: 0, pokes: 0 }
}

/** 育つまでのゲージ。さいごまで育っていたら remaining は null */
export function growthGauge({ form, growth }: CourseProgress): { remaining: number | null; ratio: number } {
  const { level } = FORMS[form]
  const need = GROWTH_NEEDS[level]
  if (need === undefined) return { remaining: null, ratio: 1 }
  const start = GROWTH_NEEDS[level - 1] ?? 0
  return { remaining: Math.max(1, need - growth), ratio: Math.min(1, (growth - start) / (need - start)) }
}

/** 1度でも遊んだ記録か */
export const hasPlayed = ({ helped, known, pokes }: CourseProgress) => helped > 0 || known.length > 0 || pokes > 0
