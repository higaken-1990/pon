// 朝7時の合図を受け取って、お知らせを出す。sw.js が読み込む。文は src/morning/index.ts が書いておく。
// 合図が来たのに何も出さないと、Chrome が代わりの文を出すので、読めない時も必ず1つ出す
const two = (value) => String(value).padStart(2, '0')

async function readBoast() {
  const day = new Date(Date.now() - 86_400_000)
  const page = `/morning/${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`
  const kept = await (await caches.open('pon-morning')).match(page)
  return kept?.json()
}

async function showMorning() {
  const { title = 'おはよう、せんせい！', body = 'ポンは きょうも やらかす よていです。' } =
    (await readBoast().catch(() => undefined)) ?? {}
  await self.registration.showNotification(title, { body, icon: 'icon.png', lang: 'ja', tag: 'pon-morning' })
}

async function openPon() {
  const [page] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  await (page ? page.focus() : self.clients.openWindow('/index.html'))
}

self.addEventListener('push', (event) => event.waitUntil(showMorning()))
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(openPon())
})
