// 記録のまとめ。鍵を渡した相手（家族の Discord の AI）だけが読める。決めたことは docs/decisions/008-report.md
import { COURSES } from '../src/lessons'
import { hash } from './family'

export const DAY_MS = 86_400_000
const JAPAN_MS = 9 * 60 * 60 * 1000
export const MOST_DAYS = 180

const GUIDE =
  '1行は、1人の子が、その日に、その種類の問題で遊んだまとめ。子どもは、まちがえるキャラクター「ポン」に教える先生の役。' +
  '出た=問題が出た回数。教えた=直して教え終わった回数。囲む所をまちがえた・答えをまちがえた・わけをまちがえた=選び直した回数。' +
  '見のがした=ポンのまちがいに気づかず先へ進んだ回数。わかりにくい=「わかりにくい」ボタンを押した回数。' +
  '数が少ない時は、得意・苦手と決めつけない。'

/** 1行ごとに「それまでに出た問題の数」を付けると、同じ数の行が、同じ1問で起きたことになる */
const SUMS = `
WITH own AS MATERIALIZED (
  SELECT name, at, what, detail, sum(what = 'question') OVER (PARTITION BY device ORDER BY n) AS nth
  FROM player JOIN member USING (name) JOIN log USING (device)
  WHERE at >= ?
), question AS MATERIALIZED (
  SELECT name, nth, date(at / 1000, 'unixepoch', '+9 hours') AS day,
    detail ->> 'course' AS course, detail ->> 'skill' AS skill
  FROM own WHERE what = 'question'
)
SELECT name, day, course, skill,
  sum(what = 'question') AS asked,
  sum(what = 'phase' AND detail ->> 'phase' = 'praise') AS taught,
  sum(what = 'circle' AND NOT detail ->> 'right') AS circle,
  sum(what = 'choose' AND NOT detail ->> 'right') AS choose,
  sum(what = 'teach' AND detail ->> 'joke' >= 0) AS reason,
  sum(what = 'phase' AND detail ->> 'phase' = 'lost') AS missed,
  sum(what = 'press' AND detail ->> 'button' = 'unclear') AS unclear
FROM question JOIN own USING (name, nth)
GROUP BY name, day, course, skill ORDER BY day, name, course, skill`

export type Sum = Record<'name' | 'day' | 'course' | 'skill', string> &
  Record<'asked' | 'taught' | 'circle' | 'choose' | 'reason' | 'missed' | 'unclear', number>

export const japanDay = (now: number) => new Date(now + JAPAN_MS).toISOString().slice(0, 10)

/** きょうまでの days 日分 */
export async function sumsOf(days: number, today: string, db: D1Database): Promise<Sum[]> {
  const from = Date.parse(`${today}T00:00:00+09:00`) - (days - 1) * DAY_MS
  return (await db.prepare(SUMS).bind(from).all<Sum>()).results
}

export function namesOf({ course: courseId, skill }: Sum) {
  const course = Object.values(COURSES).find(({ id }) => id === courseId)
  return {
    course: course?.name ?? courseId,
    learned: course?.skills.find(({ id }) => id === skill)?.teaching.learned ?? skill,
  }
}

export async function report(request: Request, db: D1Database): Promise<Response> {
  const key = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1]
  const reader =
    key &&
    (await db
      .prepare('SELECT 1 FROM reader WHERE key = ?')
      .bind(await hash(key))
      .first())
  if (!reader) return new Response(null, { status: 401 })
  const days = Number(new URL(request.url).searchParams.get('days') ?? 30)
  if (!Number.isInteger(days) || days < 1 || days > MOST_DAYS) return new Response(null, { status: 400 })

  const today = japanDay(Date.now())
  const rows = (await sumsOf(days, today, db)).map((row) => {
    const { course, learned } = namesOf(row)
    return {
      子: row.name,
      日: row.day,
      コース: course,
      種類: learned,
      出た: row.asked,
      教えた: row.taught,
      囲む所をまちがえた: row.circle,
      答えをまちがえた: row.choose,
      わけをまちがえた: row.reason,
      見のがした: row.missed,
      わかりにくい: row.unclear,
    }
  })
  return Response.json({ きょう: today, 見方: GUIDE, 記録: rows }, { headers: { 'cache-control': 'no-store' } })
}
