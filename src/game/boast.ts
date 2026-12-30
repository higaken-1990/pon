// 朝のお知らせの文。前の日に本当にあったことだけを、子どもが人に見せたくなる形で言う。
// 正しく答えた割合、まちがえた数、遊ばなかった日のことは言わない
import { COURSES } from '../lessons'
import { FORMS, type FormId } from './growth'
import { helpedInTotal } from './homework'
import type { SaveData } from './save'

export type Boast = { title: string; body: string }

/** 育った、生まれた、親玉に勝った。負けた時の姿は、じまんにならないので言わない */
function newsOf(form: FormId): string | null {
  const { level, family, name } = FORMS[form]
  if (level === 'lost' || level === 'old') return null
  if (!family) return `せんせいの おかげで、「${name}」が うまれた！`
  if (level === 3) return `まちがいの おやだまに かって、「${name}」に そだった！`
  return `せんせいの おかげで、「${name}」に そだった！`
}

/** その日に教えたことの名前。新しい方から2つ */
function learnedOf({ log }: SaveData): string[] {
  const names = (log?.entries ?? []).flatMap(
    ({ k, c }) => COURSES[c].skills.find(({ id }) => id === k)?.teaching.learned ?? [],
  )
  return [...new Set(names.toReversed())].slice(0, 2)
}

/** 最後に遊んだ日のじまん。次の日の朝に読むので「きのう」と言う */
export function boastOf(save: SaveData, met: FormId | null): Boast | null {
  const { log, courses } = save
  if (!log || log.entries.length === 0) return null
  const count = log.entries.length
  // 名前の中にも「」があるので、中の方を替える
  const names = learnedOf(save).map((name) => `「${name.replaceAll('「', '『').replaceAll('」', '』')}」`)
  const lines = [
    ...(names.length > 0 ? [`${names.join('と ')}を おしえられる、りっぱな せんせいだ！`] : []),
    // r だけだと、ポンが正しい問題で、ちがう所を囲んだ時も入る。直した問題には v がある
    ...(log.entries.some(({ r, v }) => r && v)
      ? ['いちど まちがえて、じぶんで なおした。これが いちばん かっこいい！']
      : []),
    // 翻訳機が書いたような文は、ポンの持ち味。LINES と同じく、わざと
    `あなたは せんせいの おしごとを ${count}かい しました。ポンは ゆかから かんしゃ します。`,
    'この はなしは、あさごはんと いっしょに だれかに 出すと おいしいです。',
  ]
  const day = Math.floor(Date.parse(log.date) / 86_400_000)
  const news = met && newsOf(met)
  const total = helpedInTotal(courses)
  return {
    title: `きのう、ポンに ${count}もん おしえた！`,
    body: [news ?? lines[day % lines.length], total > count && `いままでに ぜんぶで ${total}もん！`]
      .filter(Boolean)
      .join(' '),
  }
}
