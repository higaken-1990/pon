// 遊んだ記録の受け口。画面のファイルは Cloudflare が配るので、ここに来るのは /api/ だけ。
// 読み出す口は作らない。記録を見るのは、鍵を持つ人だけ（cf d1 query）
import { isDay, isDevice, MOST_BYTES } from '../src/record/plays'

type Env = { DB: D1Database; LIMIT: RateLimit }

/** 記録を残しておく日数 */
const KEEP_DAYS = 180

/** 世界でいちばん早い所の、今日。これより先の日付を受け取ると、180日たっても消えない */
const latestDay = () => new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10)

const answer = (status: number) => new Response(null, { status })

async function readJson(request: Request): Promise<unknown> {
  const text = await request.text()
  if (text.length > MOST_BYTES) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

async function keep(value: unknown, db: D1Database) {
  if (!isDay(value) || value.day > latestDay()) return answer(400)
  const { device, day, version, ...body } = value
  await db.batch([
    db
      .prepare(
        `INSERT INTO plays (device, day, version, body) VALUES (?, ?, ?, ?)
         ON CONFLICT (device, day) DO UPDATE SET version = excluded.version, body = excluded.body`,
      )
      .bind(device, day, version, JSON.stringify(body)),
    db.prepare(`DELETE FROM plays WHERE day < date('now', ?)`).bind(`-${KEEP_DAYS} days`),
  ])
  return answer(204)
}

async function forget(value: unknown, db: D1Database) {
  const device = typeof value === 'object' && value !== null ? Reflect.get(value, 'device') : null
  if (!isDevice(device)) return answer(400)
  await db.prepare('DELETE FROM plays WHERE device = ?').bind(device).run()
  return answer(204)
}

export default {
  async fetch(request, env): Promise<Response> {
    if (new URL(request.url).pathname !== '/api/plays') return answer(404)
    const act = { POST: keep, DELETE: forget }[request.method]
    if (!act) return answer(405)
    // よそのページから送らせない。この種類の中身は、ブラウザが先に許しを聞きに来て、ここが断る
    if (request.headers.get('content-type') !== 'application/json') return answer(415)
    const { success } = await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? '' })
    if (!success) return answer(429)
    return act(await readJson(request), env.DB)
  },
} satisfies ExportedHandler<Env>
