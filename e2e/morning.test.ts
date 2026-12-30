// 朝のお知らせが、遊んだ所から、端末の通知に出る所までつながること。外の通知の仕組みだけは、作り物に替える
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, vi } from 'vitest'
import { dayOf } from '../src/game/homework'
import { ARRIVES_MS, sitDown, useBrowser } from './child'
import { inDb } from './db'

useBrowser()

const days = (endpoint: string) =>
  inDb((db) => db.prepare('SELECT day FROM morning WHERE endpoint = ?').all(endpoint)).map(({ day }) => day)

test('公開する設定に、日本の朝7時と7時10分の時計が入っている', () => {
  const file = join(import.meta.dirname, '../.cloudflare/output/v1/workers/default/worker.config.json')
  expect(JSON.parse(readFileSync(file, 'utf8')).triggers).toEqual([{ type: 'scheduled', schedule: '0,10 22 * * *' }])
})

test('お知らせを出すと、遊んだ日が預けられ、次の朝の合図で、教えた数が通知に出る。やめると消える', async () => {
  const child = await sitDown()
  const { context, page, press } = child
  const endpoint = `https://fcm.googleapis.com/fcm/send/${crypto.randomUUID()}`
  await context.grantPermissions(['notifications'])
  await context.addInitScript((place) => {
    let made = sessionStorage.getItem('made') !== null
    const subscription = {
      endpoint: place,
      unsubscribe: async () => {
        made = false
        sessionStorage.removeItem('made')
        return true
      },
    }
    Object.assign(PushManager.prototype, {
      getSubscription: async () => (made ? subscription : null),
      subscribe: async ({ applicationServerKey, userVisibleOnly }: PushSubscriptionOptionsInit) => {
        // 本物は、P-256 の公開の鍵（65バイト）でないと断る
        if (!userVisibleOnly || String(applicationServerKey).length !== 87) throw new Error('鍵がちがう')
        made = true
        sessionStorage.setItem('made', '1')
        return subscription
      },
    })
  }, endpoint)
  await page.reload()
  await page.locator('.cover').waitFor()

  /** 朝の合図を届けて、出ているお知らせを読む */
  const devtools = await context.newCDPSession(page)
  const registered = new Promise<string>((resolve) => {
    devtools.on('ServiceWorker.workerRegistrationUpdated', ({ registrations: [found] }) => {
      if (found) resolve(found.registrationId)
    })
  })
  await devtools.send('ServiceWorker.enable')
  const shown = () =>
    page.evaluate(async () =>
      (await (await navigator.serviceWorker.ready).getNotifications()).map(({ title, body }) => ({ title, body })),
    )
  const morning = async () =>
    devtools.send('ServiceWorker.deliverPushMessage', {
      origin: new URL(page.url()).origin,
      registrationId: await registered,
      data: '',
    })

  await press(/^1年生コース 1年生で/)
  await child.hatch()
  await child.teach()
  await child.hide()
  // 端末が許していれば、何も選ばなくても預ける
  const today = dayOf(new Date())
  await vi.waitFor(() => expect(days(endpoint)).toEqual([today]), ARRIVES_MS)
  await page.reload()
  await press('おうちの方へ')
  await press('朝の お知らせ')
  await page.getByText('いまは、お知らせします。').waitFor()

  // きのうの文が無くても、必ず1つ出す
  await morning()
  await vi.waitFor(
    async () => expect((await shown()).map(({ title }) => title)).toEqual(['おはよう、せんせい！']),
    ARRIVES_MS,
  )
  // 1日たったことにする
  await page.evaluate(
    async ([from, to]) => {
      const shelf = await caches.open('pon-morning')
      const kept = await shelf.match(`/morning/${from}`)
      if (!kept) throw new Error('文が書かれていない')
      await shelf.put(`/morning/${to}`, kept)
    },
    [today, dayOf(new Date(Date.now() - 86_400_000))] as const,
  )
  await morning()
  await vi.waitFor(async () => {
    const [notice, ...others] = await shown()
    expect(others).toEqual([])
    expect(notice?.title).toBe('きのう、ポンに 1もん おしえた！')
    expect(notice?.body).toMatch(/が うまれた！$/)
  }, ARRIVES_MS)

  await press('お知らせを やめる')
  await page.getByText('いまは、お知らせしません。').waitFor()
  expect(days(endpoint)).toEqual([])
  // やめた後は、開き直しても預けない
  await page.reload()
  await page.locator('.cover').waitFor()
  await child.hide()
  expect(days(endpoint)).toEqual([])

  await press('おうちの方へ')
  await press('朝の お知らせ')
  await press('お知らせを 出す')
  await page.getByText('いまは、お知らせします。').waitFor()
  expect(days(endpoint)).toEqual([today])
  expect((await shown()).map(({ title }) => title)).toEqual(['あさ 7じに、ここに とどくよ！'])
  await press('お知らせを やめる')
  await page.getByText('いまは、お知らせしません。').waitFor()
  await child.leave()
})
