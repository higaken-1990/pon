// 遊んだ次の朝に、家族の Discord で1人ずつに、ポンが言うお礼。
// boast.ts と同じく、まちがえた数、ほかの子との比べ、遊ばなかった日のことは言わない
import { COURSES } from '../lessons'
import type { Row } from './read'

/** 後ろに国や ことばの名前がある物は、本当にある言い回しを、わざと そのまま日本語にした物（LINES と同じ） */
export const CHEERS = [
  'わたしは あなたに ぼうしを ぬぎます。ぼうしは かぶって いません。', // 英語: かんしん する
  '1トンの ありがとうを おくります。おもいので、足に 気を つけて ください。', // 英語: 本当に ありがとう
  'あなたは ネコの パジャマです。とても ほめて います。', // 英語: さいこう
  'あなたは ロックします。石の ことでは ありません。', // 英語: かっこいい
  'あなたは、うすく きった パン いらいの すばらしい ものです。', // 英語: さいこうの もの
  'あなたは たいへん よく できました。これは ほんやくの まちがいでは ありません。',
  'はくしゅを して います。手が 4本 とも 足なので、とても むずかしいです。',
] as const

/** きょうも開きたくなる一言。急かさず、ポンのやらかしで さそう */
export const INVITES = [
  'ポンは けさ、もう ぜんぶ わかった 気が して います。とても しんぱいです。',
  'きょうの まちがいは、もう よういして あります。じしんさくです。',
  'ポンは ゆめの 中で 100てんでした。おきたら、ぜんぶ わすれて いました。',
  'ゆうべ、じぶんで じぶんに おしえたら、もっと まちがえました。せんせいは すごいです。',
  'ポンは きょう、まちがえません。…いまのが さいしょの まちがいです。',
  'ポンは えんぴつを さかさまに もって、かっこいい かおを して います。',
] as const

const at = (lines: readonly string[], turn: number) => lines[turn % lines.length]

/** rows は、きのうの問題と「はなまるを待っている」を、起きた順に。turn をずらすと、ちがう文になる。教えていなければ null */
export function cheerOf(name: string, rows: readonly Pick<Row, 'what' | 'detail'>[], turn: number): string | null {
  let learned: string | undefined
  let count = 0
  const names: string[] = []
  for (const { what, detail } of rows) {
    const { course, skill, phase } = JSON.parse(detail)
    if (what === 'question')
      learned = Object.values(COURSES)
        .find(({ id }) => id === course)
        ?.skills.find(({ id }) => id === skill)?.teaching.learned
    else if (phase === 'praise') {
      count++
      if (learned) names.unshift(learned)
    }
  }
  if (count === 0) return null
  // 名前の中にも「」があるので、中の方を替える
  const known = [...new Set(names)].slice(0, 2).map((one) => `「${one.replaceAll('「', '『').replaceAll('」', '』')}」`)
  return [
    `**${name}せんせい、きのうは ${count}もん おしえてくれて ありがとう！**`,
    known.length > 0 && `${known.join('と ')}、ポンも わかった！ …たぶん！`,
    at(CHEERS, turn),
    at(INVITES, turn),
  ]
    .filter(Boolean)
    .join('\n')
}
