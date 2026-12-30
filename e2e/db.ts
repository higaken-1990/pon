// 受け口が書いた、手元の DB を直接開く
import { globSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const state = join(import.meta.dirname, '../.cloudflare/state')
export function inDb<T>(work: (db: DatabaseSync) => T): T {
  const found = globSync('**/*.sqlite', { cwd: state }).filter((file) => {
    const db = new DatabaseSync(join(state, file), { readOnly: true })
    const has = db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'log'").get()
    db.close()
    return has
  })
  const [file] = found
  if (!file || found.length > 1) throw new Error(`DB が ${found.length} 個ある`)
  const db = new DatabaseSync(join(state, file), { timeout: 5000 })
  try {
    return work(db)
  } finally {
    db.close()
  }
}
