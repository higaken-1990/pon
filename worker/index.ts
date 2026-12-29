// 遊びのログの受け口。画面のファイルは Cloudflare が配るので、ここに来るのは /api/ だけ。
// 読み出す口は作らない。ログを見るのは、鍵を持つ人だけ（npm run log）
import { isBatch, isDevice, MOST_BYTES } from '../src/record/log'

type Env = { DB: D1Database; LIMIT: RateLimit }

/** ログを残しておく日数 */
const KEEP_DAYS = 180

const answer = (status: number) => new Response(null, { status })

async function readJson(request: Request): Promise<unknown> {
  const parts: Uint8Array[] = []
  let size = 0
  // 全部を受け取ってから測ると、大きい物でメモリを使い切られる。超えた所で受け取るのをやめる
  for await (const part of request.body ?? []) {
    size += part.length
    if (size > MOST_BYTES) return null
    parts.push(part)
  }
  try {
    return JSON.parse(await new Blob(parts).text())
  } catch {
    return null
  }
}

async function keep(value: unknown, db: D1Database) {
  if (!isBatch(value)) return answer(400)
  await db.batch([
    // 返事が届かずに同じ物がもう一度来ても、2つにしない
    db
      .prepare(
        `INSERT INTO log (device, n, at, what, detail, received)
         SELECT ?, value ->> 'n', value ->> 'at', value ->> 'what',
           json_remove(value, '$.n', '$.at', '$.what'), date('now')
         FROM json_each(?) WHERE true
         ON CONFLICT (device, n) DO NOTHING`,
      )
      .bind(value.device, JSON.stringify(value.lines)),
    db.prepare(`DELETE FROM log WHERE received < date('now', ?)`).bind(`-${KEEP_DAYS} days`),
  ])
  return answer(204)
}

async function forget(value: unknown, db: D1Database) {
  const device = typeof value === 'object' && value !== null ? Reflect.get(value, 'device') : null
  if (!isDevice(device)) return answer(400)
  await db.prepare('DELETE FROM log WHERE device = ?').bind(device).run()
  return answer(204)
}

export default {
  async fetch(request, env): Promise<Response> {
    if (new URL(request.url).pathname !== '/api/log') return answer(404)
    const act = { POST: keep, DELETE: forget }[request.method]
    if (!act) return answer(405)
    // よそのページから送らせない。この種類の中身は、ブラウザが先に許しを聞きに来て、ここが断る
    if (request.headers.get('content-type') !== 'application/json') return answer(415)
    const { success } = await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? '' })
    if (!success) return answer(429)
    return act(await readJson(request), env.DB)
  },
} satisfies ExportedHandler<Env>
