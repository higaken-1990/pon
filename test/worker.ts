// 本物の worker/index.ts と migrations/ の SQL を、手元の SQLite で動かす道具。
// D1 の中身は SQLite。batch は1つのまとまりで行う
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

// 型は worker/tsconfig.json で調べる。ここから型を追うと、画面の側の型と混ざる
const path = '../worker/index.ts'
const { default: worker } = await import(/* @vite-ignore */ path)

type Value = string | number

export function startWorker(AI?: { run: (model: string, input: unknown, options?: object) => Promise<unknown> }) {
  const db = new DatabaseSync(':memory:')
  const migrations = join(import.meta.dirname, '../migrations')
  for (const file of readdirSync(migrations).sort()) db.exec(readFileSync(join(migrations, file), 'utf8'))

  const prepare = (sql: string) => {
    const bind = (...values: Value[]) => ({
      run: async () => db.prepare(sql).run(...values),
      all: async () => ({ results: db.prepare(sql).all(...values) }),
      first: async () => db.prepare(sql).get(...values) ?? null,
    })
    return { bind, ...bind() }
  }
  async function batch(statements: { run: () => Promise<unknown> }[]) {
    db.exec('BEGIN')
    for (const statement of statements) await statement.run()
    db.exec('COMMIT')
  }
  // 画面のファイルを配る仕組みの作り物。どれを頼まれたかを、そのまま返す
  const ASSETS = { fetch: async (request: Request) => new Response(new URL(request.url).pathname) }
  let success = true
  const env = { DB: { prepare, batch }, LIMIT: { limit: async () => ({ success }) }, ASSETS, AI }
  const later: Promise<unknown>[] = []
  const context = { waitUntil: (work: Promise<unknown>) => void later.push(work) }

  return {
    db,
    fetch: (request: Request): Promise<Response> => worker.fetch(request, env, context),
    /** 1分に受け付ける数を、使い切る */
    tired: () => void (success = false),
    /** 返事をした後に続けている仕事が、全部終わるまで待つ */
    rest: () => Promise.all(later),
    call: (place: string, method: string, body?: unknown): Promise<Response> =>
      worker.fetch(
        new Request(`http://pon${place}`, {
          method,
          headers: { 'content-type': 'application/json' },
          ...(body !== undefined && { body: JSON.stringify(body) }),
        }),
        env,
        context,
      ),
    /** その時刻に、Cloudflare が決まった時刻の仕事を起こす */
    wake: (at: Date): Promise<void> => worker.scheduled({ scheduledTime: at.getTime() }, env),
  }
}
