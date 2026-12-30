// 招待リンクを開いた端末で、朝に出来た紙が、受け口を通って Discord に届くこと。Discord だけは、手元の作り物
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { buffer } from 'node:stream/consumers'
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { ARRIVES_MS, sitDown, useBrowser } from './child'
import { inDb } from './db'
import { invite } from './invite'

useBrowser()

const received: { path: string | undefined; body: string }[] = []
let busy = 0
let down = false
const discord = createServer(async (request, response) => {
  const body = (await buffer(request)).toString('latin1')
  if (down || busy > 0) {
    busy--
    response.writeHead(429).end()
    return
  }
  received.push({ path: request.url, body })
  response.writeHead(200, { 'content-type': 'application/json' }).end('{}')
})
beforeAll(async () => {
  await new Promise<void>((resolve) => discord.listen(0, '127.0.0.1', resolve))
  const { port } = discord.address() as AddressInfo
  inDb((db) => db.prepare('REPLACE INTO discord (id, url) VALUES (1, ?)').run(`http://127.0.0.1:${port}/hook`))
})
afterAll(() => {
  inDb((db) => db.exec('DELETE FROM discord'))
  discord.close()
})

test('招待した端末は、遊んだ記録を送ると、付けた呼び名と結びつく。記録を消すと、離れる', async () => {
  const child = await sitDown({ sends: true })
  const { page, press } = child
  const name = crypto.randomUUID()
  await page.evaluate((hash) => void (location.hash = hash), `#join=${invite(name)}`)
  await press('この端末を つなぐ')
  await page.getByText('つながりました。').waitFor()
  await press('ポンであそぶ')
  await child.hide()
  const device = await page.evaluate(() => String(JSON.parse(localStorage.getItem('pon-log') ?? '{}').device))
  const names = () =>
    inDb((db) => db.prepare('SELECT name FROM player WHERE device = ?').all(device)).map((row) => row.name)
  await vi.waitFor(() => expect(names()).toEqual([name]), ARRIVES_MS)
  await press('おうちの方へ')
  await press('やめて、記録を消す')
  await page.getByText('いまは、送っていません。').waitFor()
  expect(names()).toEqual([])
  await child.leave()
})

test('招待リンクでつないだ端末は、次の日の朝に出来た紙を、自分で届ける。リンクは2度は使えない', async () => {
  const child = await sitDown()
  const { page, press } = child
  const link = `#join=${invite()}`
  await page.evaluate((hash) => void (location.hash = hash), link)
  await page.getByRole('heading', { name: 'ポンの 招待' }).waitFor()
  expect(new URL(page.url()).hash, '合言葉を URL に残さない').toBe('')
  await press('この端末を つなぐ')
  await page.getByText('つながりました。').waitFor()
  const [cookie] = (await child.context.cookies()).filter(({ name }) => name === '__Host-pon')
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax' })
  await press('ポンであそぶ')

  await press(/^1年生コース 1年生で/)
  await child.hatch()
  await child.teach()
  // 1日たったことにする
  const date = await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('pon') ?? '{}')
    const now = new Date()
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 10)
    save.log.t = day.getTime()
    save.log.d = day.toLocaleDateString('sv')
    localStorage.setItem('pon', JSON.stringify(save))
    return String(save.log.d)
  })
  // 届けられなかった日は、開き直すまでは出さず、開き直すともう一度届ける
  down = true
  await page.reload()
  await page.getByText('とどけられなかった').waitFor()
  await press('もどる')
  await page.locator('.cover').waitFor()
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await page.waitForTimeout(300)
  expect(await page.locator('.cover').count()).toBe(1)
  expect(received).toEqual([])
  down = false
  busy = 0
  await page.reload()
  await page.getByText('おうちの人に とどけたよ！').waitFor()
  expect(await page.getByRole('button', { name: 'とどけたよ！' }).isDisabled()).toBe(true)
  expect(received).toHaveLength(1)
  expect(received[0]?.path).toBe('/hook?wait=true')
  expect(received[0]?.body).toContain(`filename="pon-${date}.pdf"`)
  expect(received[0]?.body).toContain('%PDF-1.4')
  expect(received[0]?.body.length).toBeGreaterThan(100_000)
  // PDF を開かなくても見えるように、中の絵も届く
  expect(received[0]?.body).toMatch(new RegExp(`filename="pon-${date}\\.jpg"[^\\xff]*\\r\\n\\r\\n\\xff\\xd8`))

  // 混んでいて断られても、少し待って送り直す。朝の分は、もう出ない
  busy = 1
  await page.reload()
  await page.locator('.cover').waitFor()
  await press('しゅくだいの かみを つくる')
  await page.locator('.picks button').first().click()
  const refused = page.waitForResponse((response) => response.url().includes('/api/sheet') && response.status() === 502)
  await press('おうちの人に とどける')
  await refused
  await vi.waitFor(() => expect(received).toHaveLength(2), ARRIVES_MS)
  await page.getByText('おうちの人に とどけたよ！').waitFor()

  await page.evaluate((hash) => void (location.hash = hash), link)
  await press('この端末を つなぐ')
  await page.getByText('このリンクは、もう使えません。').waitFor()
  await child.context.close()
})
