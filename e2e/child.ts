// 子どもの代わりに、本物の画面を触る
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright'
import { afterAll, beforeAll, expect, inject } from 'vitest'

const TABLET = { width: 800, height: 1180 }
/** せりふや間を待つ時間を、何倍で進めるか */
const SPEED = 8

/** 保存の中で、テストが見る所 */
type Saved = Record<'1' | '3', { saved: number; known: string[]; got: string[] }>
type Options = {
  size?: { width: number; height: number }
  save?: string
  /** 遊んだ記録を送る。送るのが初めの形だが、公開した直後の確かめで本番の記録に混ざらないよう、頼んだ時だけ送る */
  sends?: boolean
  /** ひっこしの前の URL から始める */
  from?: string
}
export type Child = Awaited<ReturnType<typeof sitDown>>

let browser: Browser
/** 送った物が届くまで待つ時間。vi.waitFor は1秒で諦めるので、混んだ機械では足りない */
export const ARRIVES_MS = 15_000

/** ファイルごとに1度呼ぶ */
export function useBrowser() {
  beforeAll(async () => {
    browser = await chromium.launch({ channel: 'chrome' })
  })
  afterAll(() => browser.close())
}

/** エラー、止められた読み込み、外への通信。どのテストでも、1つも無いこと */
function watch(context: BrowserContext, page: Page, urls: readonly string[]) {
  const troubles: string[] = []
  page.on('pageerror', (error) => troubles.push(`エラー ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') troubles.push(`エラー ${message.text()}`)
  })
  context.on('request', (request) => {
    const to = request.url()
    if (!urls.some((url) => to.startsWith(url)) && !/^(data|blob):/.test(to)) troubles.push(`外への通信 ${to}`)
  })
  return troubles
}

/** 新しい端末で開く */
export async function sitDown({ size = TABLET, save, sends = false, from }: Options = {}) {
  const url = inject('url')
  // 1つの送り主が1分に送れる数を、テストどうしで分け合わない。本物では Cloudflare が付けるので、手元だけ
  const sender = url.startsWith('http://localhost') && { 'cf-connecting-ip': crypto.randomUUID() }
  const context = await browser.newContext({
    viewport: size,
    acceptDownloads: true,
    ...(sender && { extraHTTPHeaders: sender }),
  })
  await context.addInitScript(
    ([speed, stored, quiet]) => {
      const wait = window.setTimeout.bind(window)
      window.setTimeout = ((run: TimerHandler, ms = 0, ...rest: unknown[]) =>
        wait(run, ms / speed, ...rest)) as typeof window.setTimeout
      // 渡さなかった時は null になって届く
      if (stored && localStorage.getItem('pon') === null) localStorage.setItem('pon', stored)
      if (quiet && localStorage.getItem('pon-log') === null) localStorage.setItem('pon-log', 'off')
    },
    [SPEED, save, !sends] as const,
  )
  // 招待した端末にする
  await context.addCookies([
    { name: '__Host-pon', value: inject('token'), domain: new URL(url).hostname, path: '/', secure: true },
  ])
  const page = await context.newPage()
  page.setDefaultTimeout(15_000)
  const troubles = watch(context, page, from ? [url, from] : [url])
  await page.goto(from ?? url)
  await page.locator('main').waitFor()

  const phase = () => page.locator('.tool').getAttribute('data-phase')
  const until = (name: string) => page.locator(`.tool[data-phase=${name}]`).waitFor()
  const press = (name: string | RegExp) => page.getByRole('button', { name }).click()
  /** 当たるまで、上から順に押す */
  const pressUntilNot = async (name: string) => {
    while ((await phase()) === name) {
      await page.locator('.tool .ink-button:enabled').first().click()
      await page.waitForTimeout(50)
    }
  }

  return {
    context,
    page,
    phase,
    until,
    press,
    /** たまごをつついて、生まれたポンと最初の問題へ進む */
    async hatch() {
      await until('egg')
      for (let tap = 0; tap < 3; tap++) await press('トントン')
      await until('ready')
      await press('つぎの ページ')
    },
    /** まちがいを囲み、答えとわけを教えて、はなまるを待つ所まで */
    async teach() {
      await until('asking')
      await press('まって！')
      await this.finish()
    },
    /** 待っているポンに教えて、はなまるを待つ所まで */
    async finish() {
      const lines = page.locator('.board button.line')
      for (let row = 0; row < (await lines.count()) && (await phase()) === 'waiting'; row++) {
        await lines.nth(row).click()
        await page.waitForTimeout(50)
      }
      await until('choosing')
      await pressUntilNot('choosing')
      await until('teaching')
      await pressUntilNot('teaching')
      await until('praise')
    },
    /** 紙のまん中に、指でぐるぐるとかく */
    async drawFlower(size: number) {
      const box = await page.locator('.pad').boundingBox()
      if (!box) throw new Error('かく紙が無い')
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
      await page.mouse.move(x, y)
      await page.mouse.down()
      for (let step = 0; step <= 60; step++) {
        const radius = (size * step) / 60
        await page.mouse.move(x + Math.cos(step * 0.3) * radius, y + Math.sin(step * 0.3) * radius)
      }
      await page.mouse.up()
    },
    saved: (): Promise<Saved> => page.evaluate(() => JSON.parse(localStorage.getItem('pon') ?? 'null')),
    /** ほかのアプリに切り替えて、画面が隠れた */
    async hide() {
      await page.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
      })
      await page.waitForTimeout(200)
    },
    async leave() {
      await context.close()
      expect(troubles).toEqual([])
    },
  }
}
