// 遊んだ翌朝の7時に、招待した端末の子を1人ずつ、家族の Discord でほめる。文は src/record/cheer.ts
import { cheerOf } from '../src/record/cheer'
import type { Row } from '../src/record/read'
import { postToDiscord } from './family'

const DAY_MS = 86_400_000
/** 朝の通知（morning.ts の MOST）と合わせて、1回に外へ送れる50までに収める。残りは10分後 */
const MOST = 4

/** ログを送ってきた端末の番号を、招待した時の呼び名と結びつける。記録を消した端末とは、結びつけない */
export const link = (name: string, device: string, db: D1Database) =>
  db.batch([
    // 呼び名を変えて招待し直した時に、1台が2人にならないように
    db.prepare('DELETE FROM player WHERE device = ? AND name <> ?').bind(device, name),
    db
      .prepare(
        `INSERT INTO player (name, device) SELECT ?1, ?2 WHERE NOT EXISTS (SELECT 1 FROM forgotten WHERE device = ?2)
         ON CONFLICT (name) DO UPDATE SET device = excluded.device WHERE device <> excluded.device`,
      )
      .bind(name, device),
  ])

export async function sendCheers(db: D1Database, now: Date) {
  // 日本の朝7時は、世界時ではまだ前の日の22時。だから、世界時の日付が「きのう」になる
  const yesterday = now.toISOString().slice(0, 10)
  const from = Date.parse(`${yesterday}T00:00:00+09:00`)
  await db.prepare('DELETE FROM player WHERE name NOT IN (SELECT name FROM member)').run()
  const { results } = await db
    .prepare('SELECT name, device, cheered FROM player ORDER BY name')
    .all<{ name: string; device: string; cheered: string | null }>()
  const place = await db.prepare('SELECT face FROM discord').first<{ face: string | null }>()
  let sent = 0
  for (const [index, { name, device, cheered }] of results.entries()) {
    if (sent === MOST) return
    if (cheered === yesterday) continue
    const { results: rows } = await db
      .prepare(
        `SELECT what, detail FROM log WHERE device = ? AND at >= ? AND at < ?
         AND (what = 'question' OR detail ->> 'phase' = 'praise') ORDER BY n`,
      )
      .bind(device, from, from + DAY_MS)
      .all<Pick<Row, 'what' | 'detail'>>()
    // きょうだいで同じ文にならないよう、並びの分だけずらす
    const content = cheerOf(name, rows, Date.parse(yesterday) / DAY_MS + index)
    if (!content) continue
    sent++
    const mark = (day: string | null) =>
      db.prepare('UPDATE player SET cheered = ? WHERE name = ?').bind(day, name).run()
    // 先に印を付ける。送った後に落ちても、同じ朝に2通は届かない
    await mark(yesterday)
    const says = {
      username: 'きゃろ',
      ...(place?.face && { avatar_url: place.face }),
      content,
      allowed_mentions: { parse: [] },
    }
    const status = await postToDiscord(db, JSON.stringify(says))
    if (status === 200) continue
    // 10分後の2回目で、もう一度だけ送る
    console.error(`ほめる言葉が送れない ${status}`)
    await mark(null)
  }
}
