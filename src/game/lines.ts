// ポンのせりふと品物の名前。画面の作りに依らない文だけを置く
import type { Course } from '../lessons/types'
import { EARLY_STOPS, FORMS, isEarly, type FormId, type Gauge, type Snack } from './growth'

/** 品物。絵は画面側が持つ */
export const THING_NAMES = ['ドーナツ', 'おにぎり', 'たこやき', 'アヒルまんじゅう'] as const
export type ThingName = (typeof THING_NAMES)[number]

/** 場面ごとに、この中から1つ言う */
export const LINES = {
  help: ['たすけて〜！', 'たいへん！', 'うわああ！', 'じけんだ！', 'ポン、ピンチ！', 'やっちゃった！'],
  why: ['どうして こうなった！？', 'ポンは なにを したの！？', 'だれの せい！？ …ポン？', 'なんで〜！？'],
  /** @ は教え終わった名前に置き換える */
  retry: [
    '「@」は もう ばっちり！ …の はず！',
    '「@」、こんどこそ！',
    'せんせい、見てて！ 「@」だよ！',
    'ねてても できるよ、「@」！',
    '「@」？ よゆう よゆう！',
  ],
  proud: ['できた！', 'かんぺき！', 'よーし！', 'ポン、てんさい！', 'はやい！ うまい！'],
  caught: ['わわっ、ばれた！', 'ギクッ！', 'えっ、そこ！？', 'にゃんと！', 'しっぽ、とれてる！？'],
  askWhy: [
    'でも、どうして？ ポンに おしえて！',
    'なんで そうなるの？',
    'わけを おしえて、せんせい！',
    'ポンにも わかるように おねがい！',
  ],
  understood: [
    'そっか！！ あたまに かみなりが おちた！',
    'なるほど！ ネコの しっぽが ピンと した！',
    'おおお！ あたまが ぴかっと した！',
    'わかった！ 足の さきまで わかった！',
    'せんせい、てんさい？',
  ],
  thanks: [
    'たすかったー！',
    'おみせが つぶれずに すんだ！',
    'おきゃくさんも ニコニコ！',
    'ごほうびの おどり！',
    'ポン、ないちゃう！',
    'これで きょうも ねむれる！',
  ],
  excuse: ['ぼくは わるくない！', 'だれが やったの！ …ポンか', 'しっぽが とれた〜！', 'えんぴつの せいだ！'],
  leaveIt: ['そこは あってると おもうなあ。', 'そこは じしん あるよ？', 'そこは へいき だよ。'],
  goodbye: [
    'ありがとう、せんせい！ つぎも ぜったい やらかす！',
    'きょうは たすかったよ。またね、せんせい！',
    'ポン、もう ねる！ またね、せんせい！',
  ],
} as const

/** 親玉が書いている間は、ポンの代わりにこちらを言う */
export const BOSS_LINES = {
  help: ['わたしの まちがい、見つけられるかな？', 'つぎは これだ！ ふっふっふ！', 'この まちがいは 手ごわいぞ！'],
  proud: ['どうだ！', 'かんぺきだ！', 'ふっふっふ！'],
  caught: ['ぐぬぬ、ばれたか！', 'なにっ、そこか！', 'ギクッ！'],
  askWhy: ['では、なぜだ？ わけを いえ！', 'どうしてか、せつめい できるかな？'],
  understood: ['ぐわー！ なおされた！', 'そ、そうだったのか！', 'しぼむー！'],
  excuse: ['ふっふっふ、だまされたな！', 'まちがいは、ふえるのだ！'],
  leaveIt: ['そこは あって いるぞ。', 'そこでは ないぞ、ふっふっふ。'],
} as const

/** 帰る前に、歩きながら言うひとりごと */
export const MURMURS = [
  'ネコじゃないよ。ワン。',
  'せなかの チャックは、ないしょ',
  'ぼくは わるくない',
  '計算は にがてだけど 顔は いい',
  '9は さかさまの 6',
  'おなか すいた',
  'ゆるくて かわいいのが、いま はやってる らしい',
  'ポンの 字は、げいじゅつ',
  'しりとりしよ。ポン！ …あっ',
  '0って おいしいの？',
  'まんじゅうは のみもの',
  'ここから だしてよ',
  'きぐるみの 中は、ちょっと あつい',
  'くりあがりは、たましいの さけび',
  '10を かりた日は、わすれない',
  'むかし、＝を とびこえた者が いた',
] as const

export const POKE_REPLIES = [
  'くすぐったい！',
  'そこは おなか',
  'にゃ… ワン！',
  'おさないで〜',
  'いま いいとこ なのに',
  'もっと そだつかな？',
] as const

/** 遊びの流れの中で、決まった時に言うせりふ */
export const SPEECH = {
  readQuestion: 'もんだいを よむね',
  bossReads: 'もんだいは これだ！',
  toldUnclear: 'わかりにくかった？ つくる人に つたえておくね！',
  listening: 'しーっ… いま きいてる',
  rereadHeard: 'ゆっくり 聞くね。メモと くらべてね',
  rereadWritten: 'ゆっくり よむね。いっしょに 見てね',
  wrongHere: (hint: string) => `ここが へん。${hint}`,
  teachMe: 'どうして そうなるのか、おしえて！',
  findIt: 'どこが へんかな？ タッチして おしえて！',
  maybeHere: 'もしかして… ここ？ ほんとうは なんだろう？',
  heard: 'こう 聞こえたよ',
  wrote: 'こう かいたよ',
  thought: 'こう かんがえたよ',
  answered: (answer: number, priceInYen: boolean) => `こたえは ${answer}${priceInYen ? '円' : 'こ'}`,
  isItRight: (proud: string, claim: string) => `${proud} ${claim}。あってる？`,
  exactly: (rest: string) => `ぴったり！ ${rest}`,
  milestone: (helped: number) => `これで ${helped}かいめ！ すごい せんせいだ！`,
  sayTogether: (english: string) => `いっしょに 言って みよう！ ${english}`,
  hungry: 'ぐぅ〜。おなか すいた！ どれを たべようかな？',
  growing: 'あれ？ からだが… ムズムズ する！',
  grownStamp: 'に そだった！',
  grown: (line: string) => `${line} せんせいの おかげだよ！`,
  newEgg: (name: string, gold: boolean) =>
    `${name}は ずかんへ おひっこし！ ${gold ? 'きんいろの' : 'あたらしい'} たまごが きたよ！`,
  tapEgg: (gold: boolean) => `${gold ? 'きんいろの ' : ''}たまごが あるよ！ ゆびで トントン して みて！`,
  hatching: 'パカッ！ うまれる！',
  bornStamp: 'が うまれた！',
  born: (line: string) => `${line} はじめまして、せんせい！`,
  bossCame: 'たいへん！ まちがいの おやだまが あらわれた！',
  bossShrank: 'ぐぬぬ…。はなまるなんか、いらないぞ！',
  bossLeft: (left: number) => `ちぢむー！ でも、まちがいは まだ ${left}こ あるぞ！`,
  bossBeaten: 'もう まちがいが ない！ まいった、せんせい！',
  bossWon: 'おやだまが にげだした！',
  lostStamp: 'に なっちゃった！',
  alsoWrong: 'そこも へん！ でも、もっと 上から おかしいかも？',
  forgotSomething: 'かいた 数字は あってるよ。でも、なにか わすれた かも…？ つぎの くらいを 見て！',
  lookElsewhere: (leaveIt: string) => `${leaveIt} ほかも 見てくれる？`,
  whatIsIt: (caught: string) => `${caught} ほんとうは なんだろう？`,
  notQuite: 'うーん、ちがうかも。',
  notThisDigit: (digit: number) => `${digit}？ うーん、いっしょに 考えて。`,
  rewriting: (understood: string) => `${understood} かきなおす！`,
  drawFlower: (thanks: string) => `ぴったり！ ${thanks} はなまるを かいて！`,
  biggerFlower: 'もっと 大きく、ぐるぐるっと！',
  gotFlower: 'やったー！ はなまるだ！',
  watchedOnly: 'ぴったり！ つぎは、せんせいも おしえてね！',
  thatsIt: 'それか！',
  thatsTheDigit: (digit: number) => `${digit}か！`,
  thatsTheWord: (word: string) => `それか！ ‹${word}›！`,
} as const

/** たまごをつついた回数ごとに言う。言い終わった次の1回で割れる */
export const CRACKING = ['コツ…', 'コツコツ…'] as const

export const SNACK_NAMES: Readonly<Record<Snack, string>> = {
  ito: 'けいと',
  kigurumi: 'きぐるみ',
  mic: 'マイク',
  enpitsu: 'えんぴつ',
  keshigomu: 'けしゴム',
}

/** 図鑑の一覧で、まだ会っていない姿の下に出すもの。おやつは絵で出す */
export function unmetLabel(form: FormId): string | { snack: Snack } {
  const { level, family } = FORMS[form]
  if (level === 0) return 'たまごから'
  if (level === 1 && family && family !== 'michella') return { snack: family }
  if (level === 3 && family) return 'おやだまに かつ'
  return level === 'lost' ? 'おやだまに まける' : '？？？'
}

function unmetTip(form: FormId): string {
  const { level, family } = FORMS[form]
  if (level === 0) return 'たまごから うまれるよ。だれが 出るかな？'
  if (level === 'lost') return 'おやだまに まけると、あえるよ。'
  if (!family) return 'おやだまに かった ポンを ぜんぶ そろえると、あえるかも…？'
  if (level === 1)
    return family === 'michella'
      ? 'ミシェイラに おやつを あげると…？'
      : `うまれたての ポンに、${SNACK_NAMES[family]}を あげると…？`
  if (level === 3) return 'まちがいの おやだまに かつと、あえるよ！'
  return isEarly(form)
    ? `かいて いる とちゅうで ${EARLY_STOPS}かい とめると、あえるかも…？`
    : 'さいごまで じっくり 見て おしえると、あえるかも…？'
}

/** 図鑑で大きく見た時の文。会った姿は育った時のせりふ、まだの姿は育て方のヒント */
export const bookText = (form: FormId, met: readonly FormId[]) =>
  met.includes(form) ? FORMS[form].line : unmetTip(form)

/** 次に育つまでを、1行で */
export function gaugeText(gauge: Gauge): string {
  if (gauge.next === 'grow') return `あと ${gauge.remaining}かいで そだつ`
  if (gauge.next === 'boss') return `あと ${gauge.remaining}かいで おやだま`
  if (gauge.next === 'egg') return 'たまごが まってる！'
  return gauge.next === 'fight' ? 'おやだまが まってる！' : 'さいごまで そだった！'
}

/** ポンが答えを出しそうになる時の、だんだん強くなる言い方 */
const HURRYING: Readonly<Record<Course['subject'], readonly [string, string, string]>> = {
  sansu: ['ちゅうもんボタンを おそうと してる…', 'ボタンを おしちゃいそう……', 'おす、おすよ………'],
  kokugo: ['この かみを わたそうと してる…', 'この かみを わたしちゃいそう……', 'わたす、わたすよ………'],
  eigo: ['メモを 見て うごきだした…', 'メモを 見て 行っちゃいそう……', '行く、行くよ………'],
}
export const hurrying = (subject: Course['subject'], tension: 0 | 1 | 2, writer: string) =>
  `${writer}が ${HURRYING[subject][tension]}`
