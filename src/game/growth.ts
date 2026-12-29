// 育ち方。たまごから5つの顔のどれかが生まれ、おやつ、教えかた、親玉との勝負で分かれていく。
// 正しく答えた割合では分けない（苦手な子だけ見劣りしないように）

import { pick } from '../lessons/random'

/** 食べたおやつで決まる家族。[はじめ, じっくり見てもらった, すぐに止めてもらった, 親玉に勝った] */
const TREE = {
  ito: ['ami', 'tebukuro', 'nagaashi', 'amiryu'],
  kigurumi: ['ushiromae', 'kaburi', 'gyugyu', 'mitsukubi'],
  mic: ['kuchi', 'berotsumuri', 'rappa', 'hoshinomi'],
  enpitsu: ['kakimachi', 'tentsunagi', 'ashidarake', 'akapen'],
  keshigomu: ['keshikasu', 'nerikeshi', 'daruma', 'kyojin'],
  // ミシェイラだけは、何を食べても この道へ進む
  michella: ['kirekawa', 'tsukiyo', 'hoshizora', 'aurora'],
} as const
export type Family = keyof typeof TREE
export type Snack = Exclude<Family, 'michella'>
export const SNACKS = ['ito', 'kigurumi', 'mic', 'enpitsu', 'keshigomu'] as const satisfies readonly Snack[]

const BABIES = ['michella', 'sakasa', 'paku', 'fuku', 'kado'] as const

/** 新しい姿。保存データに残る名前なので、公開後は変えない。並びは図鑑の順 */
export const NEW_FORM_IDS = [
  ...BABIES,
  ...TREE.ito,
  ...TREE.kigurumi,
  ...TREE.mic,
  ...TREE.enpitsu,
  ...TREE.keshigomu,
  ...TREE.michella,
  'shirohata',
  'hanamaru',
] as const

/** 前の育ち方の姿。もう育たないが、集めた子の図鑑には残す */
export const OLD_FORM_IDS = [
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

const FORM_IDS = [...NEW_FORM_IDS, ...OLD_FORM_IDS] as const
export type FormId = (typeof FORM_IDS)[number]

export type Form = {
  /** 0 は生まれたて、3 はさいご。負けた時だけの姿と、前の育ち方の姿は、段を持たない */
  level: 0 | 1 | 2 | 3 | 'lost' | 'old'
  family?: Family
  name: string
  /** 育った時のせりふ */
  line: string
}

const baby = (name: string, line: string): Form => ({ level: 0, name, line })
const grown = (family: Family, level: 1 | 2 | 3, name: string, line: string): Form => ({ level, family, name, line })
const old = (name: string, line: string): Form => ({ level: 'old', name, line })

export const FORMS: Readonly<Record<FormId, Form>> = {
  michella: baby('ミシェイラ', 'まちがえて、ポンの たまごから うまれちゃった！'),
  sakasa: baby('さかさポン', 'せかいが さかさまだ！ …ポンが さかさま？'),
  paku: baby('ぱくポン', 'あーん！ 目も 口の 中に あるよ！'),
  fuku: baby('ふくわらいポン', '目と 口、ここで あってる？'),
  kado: baby('かどまるポン', 'まだ なにも けして いないよ！'),
  ami: grown('ito', 1, 'あみまちがいポン', 'かたほうの 耳だけ、あみすぎちゃった！'),
  tebukuro: grown('ito', 2, 'てぶくろポン', 'ゆびまで あんだら、てぶくろに なった！'),
  nagaashi: grown('ito', 2, 'ながあしポン', '足だけ あみすぎた！ たかーい！'),
  amiryu: grown('ito', 3, 'あみりゅう', 'マフラーを あみすぎて、りゅうに なった！'),
  ushiromae: grown('kigurumi', 1, 'うしろまえポン', 'きぐるみ、うしろまえに きちゃった！ かんぺき！'),
  kaburi: grown('kigurumi', 2, 'かぶりすぎポン', 'きぐるみの 上に、きぐるみを かぶっちゃった！'),
  gyugyu: grown('kigurumi', 2, 'ぎゅうぎゅうポン', '1ちゃくに 3びきで 入っちゃった！ せまい！'),
  mitsukubi: grown('kigurumi', 3, 'みつくびポン', 'くびが 3つ！ いう ことが ぜんぶ ちがう！'),
  kuchi: grown('mic', 1, 'くちポン', 'ぜんぶ 口に なった！ 大きな こえが 出るぞー！'),
  berotsumuri: grown('mic', 2, 'べろつむりポン', 'べろを まいたら、おうちに なった！'),
  rappa: grown('mic', 2, 'ラッパポン', 'こえを 出しすぎて、ラッパに なった！'),
  hoshinomi: grown('mic', 3, 'ほしのみポン', 'おなかが すいて、ほしを のんじゃった！'),
  kakimachi: grown('enpitsu', 1, 'かきまちがいポン', '足を 5本 かいちゃった！'),
  tentsunagi: grown('enpitsu', 2, 'てんつなぎポン', 'じゅんばんに つないだ はず なのに！'),
  ashidarake: grown('enpitsu', 2, 'あしだらけポン', '足を かきすぎて、13本に なった！'),
  akapen: grown('enpitsu', 3, '赤ペンじゅう', 'せんせいの 赤ペンから うまれたぞ！ ガオーッ！'),
  keshikasu: grown('keshigomu', 1, 'けしカスポン', 'けした まちがいが あつまって、ポンに なった！'),
  nerikeshi: grown('keshigomu', 2, 'ねりけしポン', 'こねこね されて、とけちゃった！'),
  daruma: grown('keshigomu', 2, 'だるまポン', 'ころころ まるめて、ぼうしも かぶった！'),
  kyojin: grown('keshigomu', 3, 'けしカスきょじん', 'けしカスが 山に なって、うごきだした！'),
  kirekawa: grown('michella', 1, 'キレかわミシェイラ', 'まちがえて、かわいく なって しまった！'),
  tsukiyo: grown('michella', 2, 'つきよのミシェイラ', '月に すわったら、にあって しまった！'),
  hoshizora: grown('michella', 2, 'ほしぞらミシェイラ', 'ほうきに のったら、ほしまで とんで しまった！'),
  aurora: grown('michella', 3, 'オーロラミシェイラ', 'かったのに、かみがたが くずれて いない！'),
  shirohata: { level: 'lost', name: 'しろはたポン', line: 'まいりました！ でも、なんどでも いどめるよ！' },
  hanamaru: { level: 3, name: 'はなまるポン', line: 'まちがいを ぜんぶ なおして もらって、はなまるに なった！' },
  chibi: old('ちびポン', 'たまごから うまれたよ！'),
  megane: old('めがねポン', 'じっくり 見てくれたから、かしこく なった！'),
  hachi: old('はちまきポン', 'すぐに とめてくれたから、びっくりして 立っちゃった！'),
  hoppe: old('ほっぺポン', 'いっぱい つついたから、ほっぺが のびた！'),
  hakase: old('はかせポン', 'さかなを たべて、あたまが よく なった！'),
  tencho: old('てんちょうポン', 'たこやきを たべて、ひげが はえた！'),
  ninja: old('にんじゃポン', 'さかなを たべて、しのびあしに なった！'),
  kaizoku: old('かいぞくポン', 'たこやきを たべて、うみに でたく なった！'),
  idol: old('アイドルポン', 'さかなを たべて、キラキラに なった！'),
  yude: old('おふろポン', 'たこやきを たべて、ぽっかぽかに なった！'),
  maho: old('まほうつかいポン', 'まほうが つかえるように なった！'),
  osama: old('おうさまポン', 'おみせの おうさまに なった！'),
  lion: old('ライオンポン', 'ライオンの きぐるみに きがえた！ ガオーッ！'),
  kraken: old('サメポン', 'サメの きぐるみに きがえた！ うみの ぬしだ！'),
  niji: old('にじいろポン', 'そらを とべるように なった！'),
  taiyo: old('たいようポン', 'まちじゅうを あっためるよ！'),
  yurukawa: old('ゆるかわポン', 'はやりの かわいい きぐるみに きがえた！ こどもに もてもての はず！'),
  dekakawa: old('でかかわポン', 'ふくらみすぎた！ ふうせんで、こどもが いっぱい あつまった！'),
  uchu: old('うちゅうポン', 'ほしから やってきた！'),
}

export const isFormId = (value: unknown): value is FormId => FORM_IDS.some((id) => id === value)

/** これが全部そろうと、次のたまごから、はなまるポンが生まれる */
export const BOSS_FORMS: readonly FormId[] = Object.values(TREE).map((forms) => forms[3])

/** すぐに止めてもらって分かれた姿か */
export const isEarly = (form: FormId) => Object.values(TREE).some((forms) => forms[2] === form)

/** おやつがもらえる回数と、教えかたで分かれる回数。たまごから数える */
const SNACK_AT = 2
const BRANCH_AT = 15
/** 書いている途中で、これだけ止めてもらうと、すぐに止めた方へ分かれる */
export const EARLY_STOPS = 5
/** 親玉に勝ってから、次の親玉が来るまでに教える回数 */
const BOSS_EVERY = 50

/** 1つのコースで育っているポンの記録 */
export type CourseProgress = {
  /** 教え終わった種類 */
  readonly known: readonly string[]
  /** 子どもが自分で決めて助けた回数の合計 */
  readonly helped: number
  /** 今のポンが育つために数える回数。たまごに戻ると 0 から */
  readonly growth: number
  /** 今のポンが書いている途中で止めた回数 */
  readonly earlyStops: number
  /** 前に親玉に勝った時の、helped */
  readonly beatenAt: number
  readonly form: FormId | 'egg'
  /** 図鑑に載った姿 */
  readonly met: readonly FormId[]
}

export const newProgress = (): CourseProgress => ({
  known: [],
  helped: 0,
  growth: 0,
  earlyStops: 0,
  beatenAt: 0,
  form: 'egg',
  met: [],
})

const formOf = ({ form }: CourseProgress) => (form === 'egg' ? undefined : FORMS[form])

/** たまごか、もう育たない前の姿。次に開いた時に、たまごをかえす所から始まる */
export const isWaitingEgg = (progress: CourseProgress) => (formOf(progress)?.level ?? 'old') === 'old'

/** 1問が終わった時。見ていただけ（自分で決めていない）なら数えない */
export const countHelp = (progress: CourseProgress, byChild: boolean): CourseProgress =>
  byChild ? { ...progress, helped: progress.helped + 1, growth: progress.growth + 1 } : progress

export type NextGrowth = { type: 'none' } | { type: 'grow'; form: FormId } | { type: 'chooseSnack' }

/** countHelp のあとで呼ぶ。今このポンが育つかどうか */
export function nextGrowth(progress: CourseProgress): NextGrowth {
  const { level, family } = formOf(progress) ?? {}
  if (level === 0 && progress.growth >= SNACK_AT) return { type: 'chooseSnack' }
  if (level === 1 && family && progress.growth >= BRANCH_AT)
    return { type: 'grow', form: TREE[family][progress.earlyStops >= EARLY_STOPS ? 2 : 1] }
  return { type: 'none' }
}

/** おやつを選んだ先。どの顔からでも、どれにでもなれる。ミシェイラだけは、いつもキレかわになる */
export const formAfterSnack = (form: CourseProgress['form'], snack: Snack): FormId =>
  TREE[form === 'michella' ? 'michella' : snack][0]

/** 図鑑に載せる */
export const meet = (progress: CourseProgress, form: FormId): CourseProgress =>
  progress.met.includes(form) ? progress : { ...progress, met: [...progress.met, form] }

export const changeForm = (progress: CourseProgress, form: FormId): CourseProgress => ({
  ...meet(progress, form),
  form,
})

/** 親玉に勝った時の姿。まだ家族が決まっていない時と、もう勝った姿の時は無い */
function bossFormOf(progress: CourseProgress): FormId | null {
  const { level, family } = formOf(progress) ?? {}
  return family && level !== 3 ? TREE[family][3] : null
}
const untilBoss = ({ helped, beatenAt }: CourseProgress) => beatenAt + BOSS_EVERY - helped

/** 親玉に挑めるか。総復習なので、教え終わった種類が要る */
export const canFightBoss = (progress: CourseProgress) =>
  bossFormOf(progress) !== null && progress.known.length > 0 && untilBoss(progress) <= 0

/** 親玉に勝った */
export function beatBoss(progress: CourseProgress): CourseProgress {
  const form = bossFormOf(progress)
  return form ? { ...changeForm(progress, form), beatenAt: progress.helped } : progress
}

/** 教えかたで分かれた後なら、いつでも新しいたまごをむかえられる */
export const canHatchEgg = (progress: CourseProgress) => [2, 3].some((level) => level === formOf(progress)?.level)

/** 今のポンを図鑑へ送り、たまごをむかえる */
export const layEgg = (progress: CourseProgress): CourseProgress => ({
  ...progress,
  form: 'egg',
  growth: 0,
  earlyStops: 0,
})

/** ボス限定の6つがそろい、はなまるポンにまだ会っていない */
const isSecretNext = ({ met }: CourseProgress) =>
  BOSS_FORMS.every((form) => met.includes(form)) && !met.includes('hanamaru')

/** 画面に出す姿。はなまるポンが生まれるたまごだけは、金色 */
export type Look = FormId | 'egg' | 'gold-egg'
export const lookOf = (progress: CourseProgress): Look =>
  !isWaitingEgg(progress) ? progress.form : isSecretNext(progress) ? 'gold-egg' : 'egg'

/** たまごから生まれる。まだ会っていない顔から先に出る */
export function hatch(progress: CourseProgress): CourseProgress {
  const unmet = BABIES.filter((form) => !progress.met.includes(form))
  return changeForm(progress, isSecretNext(progress) ? 'hanamaru' : pick(unmet.length ? unmet : BABIES))
}

export type Gauge = { next: 'grow' | 'boss'; remaining: number } | { next: 'egg' | 'fight' | 'nothing' }

/** 次に起きることと、それまでの回数 */
export function gaugeOf(progress: CourseProgress): Gauge {
  if (isWaitingEgg(progress)) return { next: 'egg' }
  if (canFightBoss(progress)) return { next: 'fight' }
  const level = formOf(progress)?.level
  if (level === 3) return { next: 'nothing' }
  if (level === 2) return { next: 'boss', remaining: Math.max(1, untilBoss(progress)) }
  return { next: 'grow', remaining: Math.max(1, (level === 0 ? SNACK_AT : BRANCH_AT) - progress.growth) }
}

/** 1度でも遊んだ記録か */
export const hasPlayed = ({ helped, known, met }: CourseProgress) => helped > 0 || known.length > 0 || met.length > 0
