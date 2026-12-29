// 遊んだ記録が、画面から受け口を通って DB に入り、やめると消えること。手元の DB だけで確かめる
import { globSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { expect, inject, test } from 'vitest'
import { isDay, MOST_BYTES } from '../src/record/plays'
import { day } from '../src/record/samples'
import { sitDown, useBrowser } from './child'

useBrowser()

const state = join(import.meta.dirname, '../.cloudflare/state')
/** その端末の、DB にある行 */
function rows(device: string) {
  const found = globSync('**/*.sqlite', { cwd: state }).flatMap((file) => {
    const db = new DatabaseSync(join(state, file), { readOnly: true })
    try {
      if (!db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'plays'").get()) return []
      return [db.prepare('SELECT day, version, body FROM plays WHERE device = ? ORDER BY day').all(device)]
    } finally {
      db.close()
    }
  })
  if (found.length !== 1) throw new Error(`DB が ${found.length} 個ある`)
  return found[0]?.map(({ day: on, version, body }) => ({ day: on, version, ...JSON.parse(String(body)) })) ?? []
}
const localDay = () => new Intl.DateTimeFormat('sv-SE').format(new Date())
/** 1つの送り主が1分に送れる数を使い切らないよう、テストごとに送り主を変える */
const call = (from: string, method: string, body: unknown, type = 'application/json') =>
  fetch(`${inject('url')}api/plays`, {
    method,
    headers: { 'content-type': type, 'cf-connecting-ip': from },
    ...(method !== 'GET' && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  })

test.concurrent('何も選ばなければ、遊んでも1つも送らない', async () => {
  const child = await sitDown()
  const calls: string[] = []
  child.page.on('request', (request) => {
    if (request.url().includes('/api/')) calls.push(request.url())
  })
  await child.press(/^1年生コース 1年生で/)
  await child.teach()
  await child.hide()
  expect(calls).toEqual([])
  expect(await child.page.evaluate(() => Object.keys(localStorage))).toEqual(['pon'])
  await child.leave()
})

test.concurrent('おうちの人が選んだ端末だけ、画面を閉じると記録が入り、やめると消える', async () => {
  const child = await sitDown({ at: '#ouchi' })
  const { page, press } = child
  await page.getByText('いまは、送っていません。').waitFor()
  await press('記録を送る')
  await page.getByText('いまは、送っています。').waitFor()
  await press('ポンであそぶ')
  await press(/^1年生コース 1年生で/)
  await child.teach()
  const device = await page.evaluate(() => String(JSON.parse(localStorage.getItem('pon-plays') ?? '{}').device))
  const kept = page.waitForResponse((response) => response.url().endsWith('/api/plays'))
  await child.hide()
  expect((await kept).status()).toBe(204)
  expect(rows(device)).toMatchObject([
    {
      day: localDay(),
      version: expect.stringMatching(/^[0-9a-f]{7}$/),
      screen: { width: 800, height: 1180 },
      plays: [{ course: '1', byChild: true, end: 'praise', used: { hold: true } }],
      errors: [],
    },
  ])

  await page.goto(`${inject('url')}#ouchi`)
  await page.reload()
  await press('やめて、記録を消す')
  await page.getByText('いまは、送っていません。').waitFor()
  expect(rows(device)).toEqual([])
  expect(await page.evaluate(() => localStorage.getItem('pon-plays'))).toBeNull()
  await child.leave()
})

test.concurrent('受け口は、同じ日の記録を入れ替え、古い記録を消し、頼まれた端末の分だけを消す', async () => {
  const [mine, other] = [crypto.randomUUID(), crypto.randomUUID()]
  const from = '192.0.2.1'
  const today = { ...day, device: mine, day: localDay() }
  expect(isDay(today)).toBe(true)
  expect((await call(from, 'POST', { ...today, day: '2026-01-01' })).status).toBe(204)
  expect(rows(mine), '180日より前の分は残さない').toEqual([])
  expect((await call(from, 'POST', today)).status).toBe(204)
  expect((await call(from, 'POST', { ...today, plays: [], version: 'dev' })).status).toBe(204)
  expect(rows(mine)).toMatchObject([{ plays: [], version: 'dev' }])
  await call(from, 'POST', { ...today, device: other })
  expect((await call(from, 'DELETE', { device: mine })).status).toBe(204)
  expect(rows(mine)).toEqual([])
  expect(rows(other)).toHaveLength(1)
  await call(from, 'DELETE', { device: other })
})

test.concurrent('受け口は、決めた形のほかは何も受け取らない', async () => {
  const from = '192.0.2.2'
  const device = crypto.randomUUID()
  const good = { ...day, device }
  const tries: [number, Promise<Response>][] = [
    [400, call(from, 'POST', { ...good, note: 'x' })],
    [400, call(from, 'POST', { ...good, day: '2099-01-01' })],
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

test.concurrent('同じ所から続けて送られたら、断る', async () => {
  const answers = await Promise.all(Array.from({ length: 40 }, () => call('192.0.2.3', 'DELETE', { device: 'x' })))
  const statuses = answers.map(({ status }) => status)
  expect(statuses).toContain(400)
  expect(statuses).toContain(429)
})
