// 遊ぶ所のほかの画面も、5つの大きさで、はみ出さず、押せて、読めること。遊ぶ所は src/scenes/play/layout.test.parts.tsx が測る
import { expect, test } from 'vitest'
import { sitDown, useBrowser } from './child'
import { lookOver } from './look'

useBrowser()

const fresh = { known: [], saved: 0, n: 0, f: 0, p: 0, b: 0, form: 'egg', got: [] }
/** 次の1問で、おやつをもらって育つ。前の育ち方で会ったポンも居る */
const beforeSnack = { ...fresh, known: ['tasu'], saved: 7, n: 1, form: 'kado', got: ['chibi', 'megane', 'kado'] }
/** 次の1問の後に、親玉に挑める。たまごも選べる */
const boss = { ...fresh, known: ['carry'], saved: 49, n: 20, form: 'hoshizora', got: ['hoshizora'] }

/** きのうから7日前まで、毎日遊んだ。まだ紙にしていない */
function playedDays() {
  const digits = (...all: number[]) => all.map((digit) => ({ digit, carry: 0, voice: 'いち' }))
  const question = { form: 'column', operator: '＋', a: 48, b: 37, answer: 85, good: digits(5, 8), pon: digits(5, 7) }
  const v = { thing: 'ドーナツ', story: 'ドーナツが 8こ', reason: '10を つくる', question }
  const two = (value: number) => String(value).padStart(2, '0')
  const [log, ...past] = Array.from({ length: 7 }, (_, index) => {
    const day = new Date()
    day.setHours(10, 0, 0, 0)
    day.setDate(day.getDate() - index - 1)
    const d = `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`
    return { d, t: day.getTime(), ms: 60_000, q: [{ k: 'tasu', c: '1', r: 1, v }] }
  })
  return { log, past }
}

test.concurrent.for([
  ['タブレットの縦', 800, 1180],
  ['タブレットの横', 1180, 760],
  ['背の低い横', 1280, 627],
  ['スマホ', 390, 760],
  ['小さいスマホ', 360, 640],
] as const)('%s', async ([, width, height]) => {
  const child = await sitDown({
    size: { width, height },
    sends: true,
    save: JSON.stringify({ '1': beforeSnack, '3': boss, k1: beforeSnack, k3: fresh, e3: beforeSnack, ...playedDays() }),
  })
  const { page, press, until } = child
  /** 通知の許しを、出した時と止めた時の両方の画面を見る。本物の宛先は作らない */
  const allow = (permission: NotificationPermission) =>
    Object.defineProperty(Notification, 'permission', { value: permission, configurable: true })
  await child.context.addInitScript(allow, 'granted' as const)
  await child.context.addInitScript(() => {
    PushManager.prototype.subscribe = () => Promise.reject(new Error('作らない'))
    // 開き直す前に紙が出来上がっていると、もう出ない
    localStorage.removeItem('pon-paper')
  })
  await page.reload()
  await page.locator('.homework img').waitFor()
  const found: string[] = []
  const look = async (name: string) => {
    found.push(...(await lookOver(page)).map((trouble) => `${name}: ${trouble}`))
  }

  await look('朝に出る、前の日の紙')
  await press('もどる')
  await page.locator('.cover').waitFor()
  await look('表紙')
  await press('こくご')
  await look('表紙のこくご')
  await press('えいご')
  await press(/えいごの 声を ためす/)
  await look('表紙のえいご')
  await press('さんすう')
  await press('1年生コースの ポンずかん')
  await look('図鑑')
  await press('むかしの ポン')
  await look('むかしのポン')
  await press('とじる')

  await press(/^1年生コース 1年生で/)
  await child.teach()
  await press('かわりに かいて もらう')
  await until('snack')
  await look('おやつ')
  await press('けしゴム')
  await until('ready')
  await look('育った後')
  await press('おわる')
  await page.getByText('あしたの あさ 7じに').waitFor()
  await look('おわり')
  await press('しゅくだいの かみを つくる')
  await look('宿題を選ぶ')
  await page.locator('.picks button').first().click()
  await page.locator('.homework img').waitFor()
  await look('宿題の紙')
  await press('もどる')
  await press('ひょうしへ')
  await page.getByRole('button', { name: 'しゅくだいの かみを つくる' }).waitFor()
  await look('宿題が作れる時の表紙')

  await press(/^3年生コース 3年生で/)
  await child.teach()
  await press('かわりに かいて もらう')
  await until('ready')
  await look('親玉が来た時')
  await press('おやだまに いどむ！')
  // 急かす字はゆれるので、待たせてから測る。ゆれている間は layout.test.parts.tsx が測る
  await child.until('asking')
  await press('まって！')
  await look('親玉との勝負')
  await press('おわる')
  await press('ひょうしへ')
  await press('こくご')
  await press(/^3年生コース 3年生で/)
  await child.until('egg')
  await look('たまご')

  await press('おわる')
  await press('ひょうしへ')
  await press('おうちの方へ')
  await look('おうちの方へ')
  await press('朝の お知らせ')
  await look('朝のお知らせ')
  await press('もどる')
  await page.evaluate(allow, 'denied' as const)
  await press('朝の お知らせ')
  await page.getByText('通知が止められています').waitFor()
  await look('通知が止められている時')
  await press('もどる')
  await press('コースを さいしょから')
  await look('さいしょから')
  // 急いで2度押しても、「消す」には当たらない
  const before = await child.saved()
  const courses = page.getByRole('button', { name: /^(さんすう|こくご|えいご) / })
  expect(await courses.count()).toBe(4)
  for (let index = 0; index < 4; index++) {
    await courses.nth(index).dblclick()
    if (await page.getByRole('button', { name: 'やめる' }).isVisible()) await press('やめる')
  }
  expect(await child.saved()).toEqual(before)
  await press('さんすう 1年生コース')
  await look('消す前の確かめ')
  await press('消す')
  await look('消した後')

  await page.route('**/api/join', (route) => route.fulfill({ status: 204 }))
  await page.evaluate(() => void (location.hash = '#join=x'))
  await page.getByRole('heading', { name: 'ポンの 招待' }).waitFor()
  await look('招待')
  await press('この端末を つなぐ')
  await page.getByText('つながりました。').waitFor()
  await look('招待を受けた後')
  await press('ポンであそぶ')
  await page.getByText('招待した人の Discord に届きます').waitFor()
  await look('招待した端末の、おうちの方へ')

  expect(found).toEqual([])
  await child.leave()
})
