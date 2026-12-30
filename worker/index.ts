// 遊びのログ、朝のお知らせ、招待した端末からの宿題の紙の受け口、朝にほめる係と、画面の入口の鍵（page.ts）。
// ログそのものを読み出す口は作らない。外へ出るのは数のまとめだけで、鍵を渡した相手（report.ts）と、Discord の「/ポン」（talk.ts）に渡す
import { isBatch, isDevice, MOST_BYTES } from '../src/record/log'
import { link, sendCheers } from './cheer'
import { join, memberOf, MOST_PDF_BYTES, sendSheet } from './family'
import { book, cancel, keyOf, sendMorning } from './morning'
import { serve } from './page'
import { report } from './report'
import { talk } from './talk'

type Env = { DB: D1Database; LIMIT: RateLimit; ASSETS: Fetcher; AI: Ai }

/** ログを残しておく日数 */
const KEEP_DAYS = 180

const answer = (status: number) => new Response(null, { status })

async function read(request: Request, most: number): Promise<Blob | null> {
  const parts: Uint8Array[] = []
  let size = 0
  // 全部を受け取ってから測ると、大きい物でメモリを使い切られる。超えた所で受け取るのをやめる
  for await (const part of request.body ?? []) {
    size += part.length
    if (size > most) return null
    parts.push(part)
  }
  return new Blob(parts)
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return JSON.parse((await (await read(request, MOST_BYTES))?.text()) ?? 'null')
  } catch {
    return null
  }
}

async function keep(value: unknown, db: D1Database, request: Request) {
  if (!isBatch(value)) return answer(400)
  const keepOnly = `-${KEEP_DAYS} days`
  await db.batch([
    // 返事が届かずに同じ物がもう一度来ても、2つにしない。消した端末の物は、後から着いても入れない
    // （返事は 204 のまま。端末は送れたことにして、送り直さない）
    db
      .prepare(
        `INSERT INTO log (device, n, at, what, detail, received)
         SELECT ?, value ->> 'n', value ->> 'at', value ->> 'what',
           json_remove(value, '$.n', '$.at', '$.what'), date('now')
         FROM json_each(?) WHERE NOT EXISTS (SELECT 1 FROM forgotten WHERE device = ?)
         ON CONFLICT (device, n) DO NOTHING`,
      )
      .bind(value.device, JSON.stringify(value.lines), value.device),
    db.prepare(`DELETE FROM log WHERE received < date('now', ?)`).bind(keepOnly),
    db.prepare(`DELETE FROM forgotten WHERE received < date('now', ?)`).bind(keepOnly),
  ])
  const member = await memberOf(request, db)
  if (member) await link(member.name, value.device, db)
  return answer(204)
}

async function forget(value: unknown, db: D1Database) {
  const device = typeof value === 'object' && value !== null ? Reflect.get(value, 'device') : null
  if (!isDevice(device)) return answer(400)
  await db.batch([
    db.prepare(`INSERT INTO forgotten VALUES (?, date('now')) ON CONFLICT (device) DO NOTHING`).bind(device),
    db.prepare('DELETE FROM log WHERE device = ?').bind(device),
    db.prepare('DELETE FROM player WHERE device = ?').bind(device),
  ])
  return answer(204)
}

type Act = (value: unknown, db: D1Database, request: Request) => Promise<Response>
const PLACES: Readonly<Record<string, Readonly<Record<string, Act>>>> = {
  '/api/log': { POST: keep, DELETE: forget },
  '/api/morning': {
    POST: async (value, db) => answer((await book(value, db)) ? 204 : 400),
    DELETE: async (value, db) => answer((await cancel(value, db)) ? 204 : 400),
  },
  '/api/join': { POST: join },
}

/** 紙は大きいので、招待した端末だと分かるまで読まない */
async function takeSheet(request: Request, day: string | null, db: D1Database) {
  const member = await memberOf(request, db)
  if (!member) return answer(401)
  const body = await read(request, MOST_PDF_BYTES)
  return body ? sendSheet(day, body, member, db) : answer(413)
}

export default {
  async fetch(request, env, context): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url)
    if (!pathname.startsWith('/api/')) return serve(request, env.DB, env.ASSETS)
    if (pathname === '/api/morning' && request.method === 'GET') return new Response((await keyOf(env.DB)).public)
    if (pathname === '/api/report') return request.method === 'GET' ? report(request, env.DB) : answer(405)
    // 名前は、きゃろが答えていた頃のまま。Discord に登録してある
    if (pathname === '/api/kyaro') {
      if (request.method !== 'POST') return answer(405)
      const body = await read(request, MOST_BYTES)
      return body ? talk(request.headers, await body.text(), env, context) : answer(413)
    }
    const isSheet = pathname === '/api/sheet'
    const place = PLACES[pathname]
    if (!place && !isSheet) return answer(404)
    const act = place?.[request.method]
    if (!act && !(isSheet && request.method === 'POST')) return answer(405)
    // よそのページから送らせない。この種類の中身は、ブラウザが先に許しを聞きに来て、ここが断る
    if (request.headers.get('content-type') !== (isSheet ? 'application/pdf' : 'application/json')) return answer(415)
    const { success } = await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? '' })
    if (!success) return answer(429)
    return act ? act(await readJson(request), env.DB, request) : takeSheet(request, searchParams.get('day'), env.DB)
  },
  async scheduled({ scheduledTime }, env) {
    const now = new Date(scheduledTime)
    // 片方が転んでも、もう片方は最後まで送る
    const done = await Promise.allSettled([sendMorning(env.DB, now), sendCheers(env.DB, now)])
    for (const each of done) if (each.status === 'rejected') throw each.reason
  },
} satisfies ExportedHandler<Env>
