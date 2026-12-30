// 公開するのと同じ物を、子どもと同じように触る。ここが通らない版は公開されない
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, inject, test } from 'vitest'
import { sitDown, useBrowser } from './child'

useBrowser()
const oldSave = readFileSync(join(import.meta.dirname, 'saveFromOldVersion.json'), 'utf8')

test.concurrent('初めての子が、1問教えて、宿題の紙を作る。開き直しても続きから', async () => {
  const child = await sitDown()
  const { page, press } = child
  await press(/^1年生コース 1年生で/)
  await child.hatch()
  await child.teach()

  await child.drawFlower(10)
  await page.waitForTimeout(200)
  expect(await child.phase(), '小さい線では、はなまるにならない').toBe('praise')
  await child.drawFlower(110)
  await child.until('ready')
  await page.getByText('はなまる 1こめ').waitFor()

  await press('つぎの ページ')
  await child.until('opening')
  await press('おわる')
  await page.getByRole('heading', { name: 'きょうは 1もん おしえた！' }).waitFor()

  await press('しゅくだいの かみを つくる')
  await page.locator('.picks button').first().click()
  await page.locator('.homework img').waitFor()
  // 端末の共有は開けないので、渡された物だけ見て断る。断られたら、保存に切り替わる
  await page.evaluate(() => {
    navigator.canShare = () => true
    navigator.share = async (data) => {
      document.title = data?.files?.[0]?.type ?? ''
      throw new DOMException('共有できない端末', 'NotAllowedError')
    }
  })
  const [download] = await Promise.all([page.waitForEvent('download'), press('PDFを おくる・ほぞんする')])
  expect(await page.title(), '共有に PDF を渡す').toBe('application/pdf')
  const pdf = readFileSync(await download.path())
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
  expect(pdf.length).toBeGreaterThan(100_000)

  await page.reload()
  await page.getByRole('button', { name: '1年生コースの ポンずかん' }).waitFor()
  await page.getByText('あと 1かいで そだつ').waitFor()
  expect((await child.saved())['1']).toMatchObject({ saved: 1, known: ['tasu'] })
  await child.leave()
})

test.concurrent('紙を作り忘れた次の日は、開くと前の日の紙が出来ている。前の日の紙は後からも作れる', async () => {
  const first = await sitDown()
  await first.press(/^1年生コース 1年生で/)
  await first.hatch()
  await first.teach()
  const { log, ...rest } = await first.page.evaluate(() => JSON.parse(localStorage.getItem('pon') ?? '{}'))
  await first.leave()

  const now = new Date()
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 10)
  const two = (value: number) => String(value).padStart(2, '0')
  const date = `${yesterday.getFullYear()}-${two(yesterday.getMonth() + 1)}-${two(yesterday.getDate())}`
  const child = await sitDown({ save: JSON.stringify({ ...rest, log: { ...log, d: date, t: yesterday.getTime() } }) })
  const { page, press } = child
  await page.getByRole('heading', { name: 'きのうの かみ' }).waitFor()
  await page.locator('.homework img').waitFor()
  // 端末の共有を開くと止まるので、保存の方へ進ませる
  await page.evaluate(() => void (navigator.canShare = () => false))
  const [download] = await Promise.all([page.waitForEvent('download'), press('PDFを おくる・ほぞんする')])
  expect(download.suggestedFilename()).toBe(`pon-${date}.pdf`)
  await press('もどる')
  await page.locator('.cover').waitFor()

  await page.reload()
  await page.locator('.cover').waitFor()
  expect(await page.locator('.homework').count(), '出すのは1度だけ').toBe(0)

  await press(/^1年生コース 1年生で/)
  await child.teach()
  await press('おわる')
  await press('しゅくだいの かみを つくる')
  await page.getByRole('heading', { name: 'きょうの かみ' }).waitFor()
  await press('きのうの かみに する')
  await page.getByRole('heading', { name: 'きのうの かみ' }).waitFor()
  await page.locator('.picks button').first().click()
  await page.locator('.homework img').waitFor()
  await child.leave()
})

test.concurrent('前の版で遊んだ記録の、続きから遊べる', async () => {
  const child = await sitDown({ save: oldSave })
  const { page } = child
  await page.getByRole('button', { name: '3年生コースの ポンずかん' }).getByText('0/31').waitFor()
  await child.press('3年生コースの ポンずかん')
  // 前の育ち方で会ったポンは、別のページに残っている
  await child.press('むかしの ポン')
  expect(await page.locator('.book li').allInnerTexts()).toEqual(['ちびポン', 'はちまきポン'])
  await child.press('とじる')

  const before = JSON.parse(oldSave)
  await child.press(/^3年生コース 3年生で/)
  await page.getByText('はちまきポンは').waitFor()
  await child.hatch()
  await child.teach()
  await child.press('かわりに かいて もらう')
  await page.getByText('はなまる 4こめ').waitFor()
  const after = await child.saved()
  expect(after['3'].saved).toBe(before['3'].saved + 1)
  expect(after['3'].known).toEqual(expect.arrayContaining(before['3'].known))
  expect(after['3'].got).toEqual(expect.arrayContaining(before['3'].got))
  await child.leave()
})

test.concurrent('さいしょからは、おうちの方への中だけにあり、選んだコースだけが消える', async () => {
  const played = { known: [], saved: 3, n: 3, f: 2, p: 0, b: 0, form: 'kado', got: ['kado'] }
  const save = {
    '1': { ...played, known: ['tasu'] },
    '3': { ...played, known: ['carry'] },
    k1: played,
    k3: played,
    e3: played,
  }
  const child = await sitDown({ save: JSON.stringify(save) })
  const { page, press } = child
  const before = await child.saved()
  await page.getByRole('button', { name: '3年生コースの ポンずかん' }).waitFor()
  expect(await page.getByRole('button', { name: 'さいしょから' }).count(), '表紙には置かない').toBe(0)

  await press(/^おうちの方へ/)
  await press('コースを さいしょから')
  await press('さんすう 3年生コース')
  await page.getByText('「さんすう 3年生コース」を消しますか？').waitFor()
  await press('やめる')
  expect(await child.saved()).toEqual(before)
  await press('さんすう 3年生コース')
  await press('消す')
  await page.getByText('「さんすう 3年生コース」を消しました。').waitFor()
  expect(await page.getByRole('button', { name: 'さんすう 3年生コース' }).count()).toBe(0)
  const { 3: erased, ...rest } = await child.saved()
  expect(erased).toMatchObject({ saved: 0, known: [], got: [] })
  const { 3: _, ...others } = save
  expect(rest).toMatchObject(others)
  await child.leave()
})

test.concurrent('電波が無くても、字が出て、遊べる', async () => {
  const child = await sitDown()
  const { page, context } = child
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  await page.reload()
  await child.press(/^1年生コース 1年生で/)
  await child.hatch()
  await child.teach()
  // 絵のファイルは、使う時に初めて読む。一度も見ていないおやつや姿も、電波なしで出ること
  const drawn = await page.evaluate(async () => {
    const files = await caches.keys().then(async (names) => {
      const requests = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()))
      return requests.flat().map(({ url }) => url.split('?')[0] ?? '')
    })
    const svgs = files.filter((url) => url.endsWith('.svg'))
    const sizes = svgs.map(async (url) => {
      const image = new Image()
      image.src = url
      await image.decode()
      return image.naturalWidth
    })
    return Promise.all(sizes)
  })
  expect(drawn.length).toBeGreaterThan(0)
  expect(Math.min(...drawn)).toBeGreaterThan(0)
  const fonts = await page.evaluate(async () => {
    const loaded = await Promise.all([...document.fonts].map((font) => font.load()))
    return loaded.map(({ status }) => status)
  })
  expect(fonts).toEqual(['loaded', 'loaded', 'loaded'])
  await child.leave()
})

test.concurrent('ホーム画面に入れてあるアプリが、同じアプリのまま', async () => {
  const child = await sitDown()
  const session = await child.context.newCDPSession(child.page)
  const { appId } = await session.send('Page.getAppId')
  // 最初の版の値。変わると、入れてある子の端末では別のアプリになる
  expect(appId).toBe(`${inject('url')}index.html`)
  await child.leave()
})

test('招待していない端末には、アプリを返さない', async () => {
  const response = await fetch(inject('url'), { headers: { 'sec-fetch-dest': 'document' } })
  expect(response.status).toBe(401)
})

test.concurrent('悪い物が混ざっても、外へ送れず、差し込んだプログラムも動かない', async () => {
  const { context, page } = await sitDown()
  // 外につながったことにしておく。それでも送れなければ、ブラウザが止めている
  await context.route('https://example.com/**', (route) =>
    route.fulfill({ body: 'ok', headers: { 'access-control-allow-origin': '*' } }),
  )
  const result = await page.evaluate(async () => {
    const sent = await fetch('https://example.com/').then(
      () => true,
      () => false,
    )
    const script = document.createElement('script')
    script.textContent = "document.title = '動いた'"
    document.head.append(script)
    return { sent, title: document.title }
  })
  expect(result).toEqual({ sent: false, title: 'ポンのやらかし' })
  await context.close()
})
