// ポンのせりふと品物の名前。画面の作りに依らない文だけを置く
import type { Course } from '../lessons/types'
import { FINAL_FORMS, FORMS, childForms, type FormId } from './growth'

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
  hungry: 'ぐぅ〜。おなか すいた！ ごほうびは どれが いい？',
  growing: 'あれ？ からだが… ムズムズ する！',
  grownStamp: 'に そだった！',
  grown: (line: string) => `${line} せんせいの おかげだよ！`,
  newEgg: (name: string) => `${name}は ずかんへ おひっこし！ あたらしい たまごが きたよ！`,
  hatching: 'コツ… コツコツ… うまれる！',
  bornStamp: 'が うまれた！',
  born: (line: string) => `${line} はじめまして、せんせい！`,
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

/** まだ会っていない姿の、おやつの絵で出すヒント。どちらをあげる姿か */
export const snackFor = (form: FormId): 'fish' | 'takoyaki' => {
  const { from } = FORMS[form]
  return from && childForms(from)[0] === form ? 'fish' : 'takoyaki'
}

const SNACK_NAMES = { fish: 'さかな', takoyaki: 'たこやき' } as const

/** 図鑑の一覧で、まだ会っていない姿の下に出すもの */
export function unmetLabel(form: FormId): string | { snack: 'fish' | 'takoyaki' } {
  const { how, level } = FORMS[form]
  if (how) return how
  if (form === 'uchu') return `${FINAL_FORMS.length}しゅるい そろうと…？`
  return level === 2 ? { snack: snackFor(form) } : '？？？'
}

function unmetTip(form: FormId, met: readonly FormId[]): string {
  const { how, from, level } = FORMS[form]
  if (form === 'uchu') return 'さいごの ポンを ぜんぶ そろえると、あえるかも…？'
  if (how) return `ヒント：${how}と、あえるよ！`
  if (!from || !met.includes(from)) return 'まだ あって いない ポンから そだつよ。'
  const previous = FORMS[from].name
  return level === 2
    ? `${previous}に、${SNACK_NAMES[snackFor(form)]}を あげると…？`
    : `${previous}が もっと そだつと…？`
}

/** 図鑑で大きく見た時の文。会った姿は育った時のせりふ、まだの姿は育て方のヒント */
export const bookText = (form: FormId, met: readonly FormId[]) =>
  met.includes(form) ? (FORMS[form].line ?? 'たまごから うまれたよ！') : unmetTip(form, met)

/** ポンが答えを出しそうになる時の、だんだん強くなる言い方 */
const HURRYING: Readonly<Record<Course['subject'], readonly [string, string, string]>> = {
  sansu: ['ちゅうもんボタンを おそうと してる…', 'ボタンを おしちゃいそう……', 'おす、おすよ………'],
  kokugo: ['この かみを わたそうと してる…', 'この かみを わたしちゃいそう……', 'わたす、わたすよ………'],
  eigo: ['メモを 見て うごきだした…', 'メモを 見て 行っちゃいそう……', '行く、行くよ………'],
}
export const hurrying = (subject: Course['subject'], tension: 0 | 1 | 2) => `ポンが ${HURRYING[subject][tension]}`
