// 招待した端末だけがアプリを開ける。前の版で遊んでいる端末は、遊べなくならない
import { chromium, type Browser, type BrowserContext } from 'playwright'
import { afterAll, beforeAll, expect, inject, test } from 'vitest'
import { invite } from './invite'
import { lookOver } from './look'

let browser: Browser
beforeAll(async () => {
  browser = await chromium.launch({ channel: 'chrome' })
})
afterAll(() => browser.close())

const url = () => inject('url')

/** 招待していない端末 */
async function stranger(size = { width: 800, height: 1180 }) {
  const context = await browser.newContext({
    viewport: size,
    extraHTTPHeaders: { 'cf-connecting-ip': crypto.randomUUID() },
  })
  const page = await context.newPage()
  page.setDefaultTimeout(15_000)
  return { context, page }
}

const registered = (context: BrowserContext) => context.serviceWorkers().length
const locked = { name: '招待リンクが いります' }
const cover = { name: /^1年生コース 1年生で/ }

test('招待していない端末には、鍵のページだけを返し、何も取り置かない', async () => {
  const { context, page } = await stranger({ width: 360, height: 640 })
  const response = await page.goto(url())
  expect(response?.status()).toBe(401)
  expect(response?.headers()['cache-control']).toBe('no-store')
  await page.getByRole('heading', locked).waitFor()
  expect(await lookOver(page)).toEqual([])
  expect(await page.locator('.cover').count()).toBe(0)
  // アプリと違い、Service Worker を登録しない
  await page.waitForTimeout(1500)
  expect(registered(context)).toBe(0)
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0)
  expect((await page.goto(`${url()}index.html`))?.status()).toBe(401)
  await context.close()
})

test('招待リンクを開くと、アプリになる。記録は残り、次からは電波が無くても開ける', async () => {
  const { context, page } = await stranger()
  await page.goto(url())
  await page.getByRole('heading', locked).waitFor()
  await page.evaluate(() => localStorage.setItem('kept', '1'))
  const link = invite()
  await page.goto(`${url()}#join=${link}`)
  await page.getByRole('heading', { name: 'ポンの 招待' }).waitFor()
  expect(new URL(page.url()).hash, '合言葉を URL に残さない').toBe('')
  await page.getByRole('button', { name: 'この端末を つなぐ' }).click()
  await page.getByText('つながりました。').waitFor()
  await page.getByRole('button', { name: 'ポンであそぶ' }).click()
  await page.getByRole('button', cover).waitFor()
  expect(await page.evaluate(() => [localStorage.getItem('kept'), localStorage.getItem('pon-family')])).toEqual([
    '1',
    '1',
  ])
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', cover).waitFor()
  await context.close()
})

test('前の版で遊んでいる端末は、招待が無くても新しい版を受け取って遊べて、招待リンクでつながる', async () => {
  const { context, page } = await stranger()
  await page.goto(url())
  // 前の版の Service Worker が新しい版を取り置くのと同じことを、招待の無い端末でさせる
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js')
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await page.getByRole('button', cover).waitFor()
  expect(await context.cookies()).toEqual([])
  const link = invite()
  await page.evaluate((code) => void (location.hash = `#join=${code}`), link)
  await page.getByRole('button', { name: 'この端末を つなぐ' }).click()
  await page.getByText('つながりました。').waitFor()
  await context.close()
})
