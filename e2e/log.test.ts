// 遊びのログが、画面から受け口を通って DB に入り、やめると消えること。手元の DB だけで確かめる
import { globSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { expect, inject, test, vi } from 'vitest'
import { MOST_BYTES } from '../src/record/log'
import { readLog, type Row } from '../src/record/read'
import { batch, lines } from '../src/record/samples'
import { sitDown, useBrowser } from './child'

useBrowser()

const state = join(import.meta.dirname, '../.cloudflare/state')
/** 受け口が書いた、手元の DB を直接開く */
function inDb<T>(work: (db: DatabaseSync) => T): T {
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
const rows = (device: string) =>
  inDb((db) =>
    db
      .prepare('SELECT device, n, at, what, detail FROM log WHERE device = ? ORDER BY n')
      .all(device)
      .map((row) => ({ ...row }) as Row),
  )
/** 1つの送り主が1分に送れる数を使い切らないよう、テストごとに送り主を変える。数は、流し直しても残っている */
const call = (from: string, method: string, body: unknown, type = 'application/json') =>
  fetch(`${inject('url')}api/log`, {
    method,
    headers: { 'content-type': type, 'cf-connecting-ip': from },
    ...(method !== 'GET' && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  })

test.concurrent('やめた端末からは、開き直して遊んでも1つも送らない', async () => {
  const child = await sitDown({ sends: true })
  await child.press('おうちの方へ（記録を送っています）')
  await child.press('やめて、記録を消す')
  await child.page.getByText('いまは、送っていません。').waitFor()
  const calls: string[] = []
  child.page.on('request', (request) => {
    if (request.url().includes('/api/')) calls.push(request.url())
  })
  await child.page.reload()
  await child.page.getByRole('button', { name: 'おうちの方へ', exact: true }).waitFor()
  await child.press(/^1年生コース 1年生で/)
  await child.hatch()
  await child.until('asking')
  // 送らないのに「つたえておくね」と言わないように、ボタンも出さない
  expect(await child.page.getByRole('button', { name: 'わかりにくい' }).count()).toBe(0)
  await child.teach()
  await child.hide()
  expect(calls).toEqual([])
  expect(await child.page.evaluate(() => localStorage.getItem('pon-log'))).toBe('off')
  await child.leave()
})

test.concurrent('何も選ばなくても、開いた時と画面を閉じた時にログが入り、やめると消える', async () => {
  const child = await sitDown({ sends: true })
  const { page, press } = child
  const device = await page.evaluate(() => String(JSON.parse(localStorage.getItem('pon-log') ?? '{}').device))
  await vi.waitFor(() => expect(rows(device).map(({ what }) => what)).toEqual(['start']))
  await press(/^1年生コース 1年生で/)
  await child.hatch()
  await child.until('asking')
  await press('わかりにくい')
  await page.getByText('つたえておくね').waitFor()
  expect(await page.getByRole('button', { name: 'つたえたよ' }).isDisabled()).toBe(true)
  await child.finish()
  const kept = page.waitForResponse((response) => response.url().endsWith('/api/log'))
  await child.hide()
  expect((await kept).status()).toBe(204)

  // 遊んだ通りに、問題つきで読める
  const story = readLog(rows(device)).map((line) => line.replace(/^\S+ \S+ \(\d+秒\) /, ''))
  expect(story[1]).toMatch(/^開いた（版 [0-9a-f]{7}、画面 800×1180）$/)
  expect(story[2]).toBe('たまごを出した')
  expect(story.join('\n')).toMatch(/^問題: 1年生コース /m)
  expect(story.join('\n')).toMatch(/正しくは/)
  // child.ts は、合うまで順に試す。まちがえた物も、押した順に残る
  const did = story.filter((line) => /^「わかり|^「まって|^[○×]|^画面が隠れた/.test(line)).join('\n')
  expect(did).toMatch(
    /^「わかりにくい」\n(× \d行目を囲んだ\n)*○ \d行目を囲んだ\n(× 答えに「.+」を選んだ\n)*○ 答えに「.+」を選んだ\n(× とぼけたわけ（\dつ目）を選んだ\n)*○ 正しいわけを選んだ\n画面が隠れた$/,
  )

  await page.reload()
  // 開き直した所も分かる。版や画面の大きさが変わっているかもしれないので
  await vi.waitFor(() => expect(rows(device).filter(({ what }) => what === 'start')).toHaveLength(2))
  await press('おうちの方へ（記録を送っています）')
  await page.getByText('いまは、送っています。').waitFor()
  await press('やめて、記録を消す')
  await page.getByText('いまは、送っていません。').waitFor()
  expect(rows(device)).toEqual([])

  // もう一度選ぶと、画面を閉じるのを待たずに届く
  await press('記録を送る')
  const again = await page.evaluate(() => String(JSON.parse(localStorage.getItem('pon-log') ?? '{}').device))
  expect(again).not.toBe(device)
  await vi.waitFor(() => expect(rows(again).map(({ what }) => what)).toEqual(['start']))
  await press('やめて、記録を消す')
  await page.getByText('いまは、送っていません。').waitFor()
  await child.leave()
})

test.concurrent('受け口は、同じ物を2度入れず、古い物を消し、頼まれた端末の分だけを消す', async () => {
  const [mine, other] = [crypto.randomUUID(), crypto.randomUUID()]
  const from = crypto.randomUUID()
  expect((await call(from, 'POST', { device: mine, lines: lines.slice(0, 3) })).status).toBe(204)
  // 返事が届かなかった時は、同じ物が続きと一緒にもう一度来る
  expect((await call(from, 'POST', { device: mine, lines })).status).toBe(204)
  const found = rows(mine).map(({ n, at, what, detail }) => ({ n, at, what, ...JSON.parse(detail) }))
  expect(found).toEqual(lines)

  inDb((db) => db.prepare("UPDATE log SET received = date('now', '-181 days') WHERE device = ? AND n = 1").run(mine))
  inDb((db) => db.prepare("UPDATE log SET received = date('now', '-180 days') WHERE device = ? AND n = 2").run(mine))
  expect((await call(from, 'POST', { device: other, lines })).status).toBe(204)
  expect(rows(mine).map(({ n }) => n)).toEqual(lines.slice(1).map(({ n }) => n))

  expect((await call(from, 'DELETE', { device: mine })).status).toBe(204)
  expect(rows(mine)).toEqual([])
  expect(rows(other)).toHaveLength(lines.length)
  await call(from, 'DELETE', { device: other })
})

test.concurrent('受け口は、決めた形のほかは何も受け取らない', async () => {
  const from = crypto.randomUUID()
  const device = crypto.randomUUID()
  const good = { ...batch, device }
  const tries: [number, Promise<Response>][] = [
    [400, call(from, 'POST', { ...good, note: 'x' })],
    [400, call(from, 'POST', { ...good, lines: [...lines, { what: 'memo', n: 99, at: 1 }] })],
    [400, call(from, 'POST', 'こわれた')],
    [400, call(from, 'POST', JSON.stringify(good) + ' '.repeat(MOST_BYTES))],
    [400, call(from, 'DELETE', { device: "' OR 1=1 --" })],
    [400, call(from, 'DELETE', 'null')],
    [415, call(from, 'POST', good, 'text/plain')],
    [405, call(from, 'GET', null)],
    [405, call(from, 'PUT', good)],
    [404, fetch(`${inject('url')}api/other`)],
  ]
  for (const [status, response] of tries) expect((await response).status).toBe(status)
  expect(rows(device)).toEqual([])
})

test.concurrent('受け口は、大きすぎる物を、終わりまで待たずに断る', async () => {
  const endless = new ReadableStream({
    start: (stream) => stream.enqueue(new Uint8Array(MOST_BYTES + 1).fill(32)),
  })
  // 流しながら送る時に要る duplex は、ブラウザの型にまだ無い
  const half = { duplex: 'half' }
  const response = await fetch(`${inject('url')}api/log`, {
    ...half,
    method: 'POST',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': crypto.randomUUID() },
    body: endless,
    signal: AbortSignal.timeout(10_000),
  })
  expect(response.status).toBe(400)
})

test.concurrent('同じ所から続けて送られたら、断る', async () => {
  const from = crypto.randomUUID()
  const answers = await Promise.all(Array.from({ length: 40 }, () => call(from, 'DELETE', { device: 'x' })))
  const statuses = answers.map(({ status }) => status)
  expect(statuses).toContain(400)
  expect(statuses).toContain(429)
})
