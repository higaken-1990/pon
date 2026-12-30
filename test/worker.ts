// 本物の worker/index.ts と migrations/ の SQL を、手元の SQLite で動かす道具。
// D1 の中身は SQLite。batch は1つのまとまりで行う
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

// 型は worker/tsconfig.json で調べる。ここから型を追うと、画面の側の型と混ざる
const path = '../worker/index.ts'
const { default: worker } = await import(/* @vite-ignore */ path)

type Value = string | number

export function startWorker() {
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
  const env = { DB: { prepare, batch }, LIMIT: { limit: async () => ({ success: true }) }, ASSETS }

  return {
    db,
    fetch: (request: Request): Promise<Response> => worker.fetch(request, env),
    call: (place: string, method: string, body?: unknown): Promise<Response> =>
      worker.fetch(
        new Request(`http://pon${place}`, {
          method,
          headers: { 'content-type': 'application/json' },
          ...(body !== undefined && { body: JSON.stringify(body) }),
        }),
        env,
      ),
    /** その時刻に、Cloudflare が決まった時刻の仕事を起こす */
    wake: (at: Date): Promise<void> => worker.scheduled({ scheduledTime: at.getTime() }, env),
  }
}
