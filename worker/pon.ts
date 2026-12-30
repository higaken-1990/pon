// 家族の Discord で話すポン。日替わりで、生まれたての姿の1体が出てくる。名前の正本は src/game/growth.ts、
// 顔は今の絵から作った public/faces/（npm run faces）。ここに姿の名前や昔の設定を書き写さない
import { FORMS, type FormId } from '../src/game/growth'
import { postToDiscord } from './family'
import { DAY_MS, japanDay } from './report'

/**
 * 話すポンと、AI に教える体のようす。どの子も早くに会う姿だけにして、図鑑の楽しみを先に見せない。
 * ミシェイラは、招待した人の Muse の顔と同じなので入れない
 */
const TALKERS = [
  ['sakasa', 'さかさまの ネコ。頭が 下で 足が 上なのに、せかいの方が さかさまだと 思っている'],
  ['paku', '体が ぜんぶ 大きな 口。目も 口の 中に ある。歯は 2本'],
  ['fuku', 'ふくわらいの 顔だけの 体。目と はなと 口の 場所が ばらばらで、どこが 正しいか 分からない'],
  ['kado', 'あたらしい けしゴム。かどが 1つ 黒く よごれているのに、まだ なにも けして いないと 言いはる'],
] as const satisfies readonly (readonly [FormId, string])[]

/** その日の1体。日本の1日の間は変わらないので、話の途中で別のポンにならない */
export function ponOf(now: number) {
  const [id, body] = TALKERS[(Date.parse(japanDay(now)) / DAY_MS) % TALKERS.length] ?? TALKERS[0]
  return { id, body, name: FORMS[id].name, line: FORMS[id].line }
}

/** Discord の決まりの番号。リンクの中身を出さない */
const NO_PREVIEW = 4

/** その日のポンの名前と顔で、家族の Discord に話す。返事の番号は postToDiscord と同じ */
export async function sayAsPon(db: D1Database, now: number, content: string) {
  // face は、このアプリの中の絵の URL。となりに faces/ がある
  const place = await db.prepare('SELECT face FROM discord').first<{ face: string | null }>()
  const { id, name } = ponOf(now)
  const says = {
    username: name,
    ...(place?.face && { avatar_url: new URL(`/faces/${id}.png`, place.face).href }),
    content,
    allowed_mentions: { parse: [] },
    flags: NO_PREVIEW,
  }
  return postToDiscord(db, JSON.stringify(says))
}
