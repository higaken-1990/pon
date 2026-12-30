// 手元の DB に招待を1つ作り、合言葉を返す（scripts/invite.mjs が本物に作るのと同じ形）
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { inDb } from './db'

export function invite(name: string = randomUUID()): string {
  const code = randomBytes(32).toString('base64url')
  const hash = createHash('sha256').update(code).digest('hex')
  inDb((db) => db.prepare("INSERT INTO member VALUES (?, ?, NULL, date('now'))").run(name, hash))
  return code
}
