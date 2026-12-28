// 声に出す読み。端末の声に数字を渡すと英語で読むことがあるので、数は全部カタカナにしてから渡す
const DIGIT = ['', 'イチ', 'ニ', 'サン', 'ヨン', 'ゴ', 'ロク', 'ナナ', 'ハチ', 'キュウ'] as const
const COUNT = ['', 'ヒトツ', 'フタツ', 'ミッツ', 'ヨッツ', 'イツツ', 'ムッツ', 'ナナツ', 'ヤッツ', 'ココノツ'] as const
const UNIT: Record<string, string> = {
  km: 'キロメートル',
  kg: 'キログラム',
  cm: 'センチ',
  m: 'メートル',
  g: 'グラム',
  L: 'リットル',
}
const SIGN: Record<string, string> = {
  '－': 'ひく',
  '＋': 'たす',
  '×': 'かける',
  '÷': 'わる',
  '＝': 'は ',
  '□': 'しかく',
}

const place = (digit: number, unit: string, special: Record<number, string> = {}) =>
  digit === 0 ? '' : digit === 1 ? unit : (special[digit] ?? DIGIT[digit] + unit)

/** 0 から 99999 までの数の読み */
export function readNumber(n: number): string {
  if (n > 9999) return `${readNumber(Math.floor(n / 10000))}マン${n % 10000 ? readNumber(n % 10000) : ''}`
  if (n === 0) return 'ゼロ'
  const at = (unit: number) => Math.floor(n / unit) % 10
  return (
    place(at(1000), 'セン', { 3: 'サンゼン', 8: 'ハッセン' }) +
    place(at(100), 'ヒャク', { 3: 'サンビャク', 6: 'ロッピャク', 8: 'ハッピャク' }) +
    place(at(10), 'ジュウ') +
    DIGIT[at(1)]
  )
}

const SHORT: Record<string, string> = { イチ: 'イッ', ハチ: 'ハッ', ロク: 'ロッ', ジュウ: 'ジュッ', ヒャク: 'ヒャッ' }
/** 「8こ」の ハチ を ハッ のようにつめる。except の読みはつめない */
const shorten = (reading: string, except: readonly string[] = []) =>
  reading.replace(/(イチ|ハチ|ロク|ジュウ|ヒャク)$/, (end) => (except.includes(end) ? end : (SHORT[end] ?? end)))

function readCounted(n: number, counter: string | undefined): string {
  const plain = readNumber(n)
  const short = shorten(plain)
  const yo = plain.replace(/ヨン$/, 'ヨ')
  switch (counter) {
    case 'こ':
      return `${short}コ`
    case 'かい':
    case '回':
      return `${short}カイ`
    case '分':
    case 'ふん':
    case 'ぷん':
      return short + (/(ッ|サン|ヨン)$/.test(short) ? 'プン' : 'フン')
    case '本':
      return short + (short.endsWith('ッ') ? 'ポン' : short.endsWith('サン') ? 'ボン' : 'ホン')
    case '時間':
      return `${plain}ジカン`
    case '時':
    case 'じ':
      return `${yo
        .replace(/ナナ$/, 'シチ')
        .replace(/キュウ$/, 'ク')
        .replace('ゼロ', 'レイ')}ジ`
    case 'つ':
      return COUNT[n] || `${plain}コ`
    case '人':
      return n === 1 ? 'ヒトリ' : n === 2 ? 'フタリ' : `${yo}ニン`
    case '円':
      return `${yo}エン`
    case 'はこ':
    case 'めもり':
      return (n === 1 ? 'ヒト' : n === 2 ? 'フタ' : plain) + (counter === 'はこ' ? 'ハコ' : 'メモリ')
    case 'cm':
      return `${shorten(plain, ['ロク'])}センチ`
    case 'km':
    case 'kg':
    case 'キロ':
      return shorten(plain, ['イチ', 'ハチ']) + (UNIT[counter] ?? counter)
    default:
      return plain + (counter ? (UNIT[counter] ?? counter) : '')
  }
}

/** 画面の文を、端末の日本語の声に渡す文にする */
export const toSpeech = (text: string) =>
  text
    .replace(
      /(\d+)\.(\d+)/g,
      (_, whole: string, decimals: string) =>
        `${+whole ? shorten(readNumber(+whole)) : 'レイ'}テン${[...decimals].map((d) => readNumber(+d)).join('')}`,
    )
    .replace(
      /(\d+)(km|cm|kg|キロ|m|g|L|こ|かい|回|つ|時間|時|じ|分|ふん|ぷん|本|人|円|はこ|めもり)?/g,
      (_, n: string, counter?: string) => readCounted(+n, counter),
    )
    .replace(/km|cm|kg|m|g|L/g, (unit) => UNIT[unit] ?? unit)
    .replace(/[－＋×÷＝□]/g, (sign) => SIGN[sign] ?? sign)
    .replace(/[…！]+/g, '。')
    .replace(/[。\s]*？[。\s]*/g, '？')
