// 朝7時のお知らせ。予約を預かり、時間が来たら合図だけを送る。文は端末が自分の記録から出すので、ここは知らない

/** Chrome の通知の届け先。決めないと、だれかが書いた宛先へ Worker が送ってしまう */
const PLACE = 'https://fcm.googleapis.com'
/** 無料の枠で、1回に外へ送れるのは50まで。残りは10分後の2回目が送る。
 * 選ぶのは順番ではなく、でたらめに。先に偽の宛先をたくさん入れられても、本物が全部後ろに回らないように */
// ponytail: 1日90台まで。超えそうなら、cron の時刻を足す
const MOST = 45
/** 昼を過ぎた朝のお知らせは、届けなくていい */
const TTL_SECONDS = 5 * 60 * 60
const DAY_MS = 86_400_000
const SEVEN_MS = 22 * 60 * 60 * 1000
const ALGORITHM = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : null

function endpointOf(value: unknown): string | null {
  const endpoint = field(value, 'endpoint')
  if (typeof endpoint !== 'string' || endpoint.length > 1000 || !URL.canParse(endpoint)) return null
  return new URL(endpoint).origin === PLACE ? endpoint : null
}

/** 遊んだ日。端末の時計のずれを見て、前後2日まで */
function dayOf(value: unknown): string | null {
  const day = field(value, 'day')
  if (typeof day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(day)) return null
  return Math.abs(Date.parse(day) - Date.now()) < 2 * DAY_MS ? day : null
}

const put = (db: D1Database, endpoint: string, day: string) =>
  db.prepare('INSERT INTO morning VALUES (?, ?) ON CONFLICT DO NOTHING').bind(endpoint, day).run()

/** 予約を1つ預かる。形が合わなければ false */
export async function book(value: unknown, db: D1Database): Promise<boolean> {
  const [endpoint, day] = [endpointOf(value), dayOf(value)]
  if (!endpoint || !day) return false
  // 次の朝の7時（世界時で、その日の22時）を過ぎてから来た物は、もう送った後かもしれない。入れると2通目が出る
  if (Date.now() < Date.parse(day) + SEVEN_MS) await put(db, endpoint, day)
  return true
}

export async function cancel(value: unknown, db: D1Database): Promise<boolean> {
  const endpoint = endpointOf(value)
  if (!endpoint) return false
  await db.prepare('DELETE FROM morning WHERE endpoint = ?').bind(endpoint).run()
  return true
}

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
const encode = (value: unknown) => base64url(new TextEncoder().encode(JSON.stringify(value)))

type Key = { public: string; private: string }
export async function keyOf(db: D1Database): Promise<Key> {
  const read = () => db.prepare('SELECT public, private FROM morning_key').first<Key>()
  const kept = await read()
  if (kept) return kept
  const pair = (await crypto.subtle.generateKey(ALGORITHM, true, ['sign', 'verify'])) as CryptoKeyPair
  const open = (await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer
  const secret = JSON.stringify(await crypto.subtle.exportKey('jwk', pair.privateKey))
  // 同時に2つ来ても、先に入った1つを使う
  await db
    .prepare('INSERT INTO morning_key VALUES (1, ?, ?) ON CONFLICT DO NOTHING')
    .bind(base64url(new Uint8Array(open)), secret)
    .run()
  const made = await read()
  if (!made) throw new Error('鍵が作れない')
  return made
}

/** 送り主の証明（RFC 8292）。宛先はどれも同じ所なので、1回作れば全部に使える */
async function passOf(key: Key, now: Date): Promise<string> {
  const claims = {
    aud: PLACE,
    exp: Math.floor(now.getTime() / 1000) + 12 * 60 * 60,
    sub: 'https://higaken-1990.github.io/pon/',
  }
  const text = `${encode({ typ: 'JWT', alg: 'ES256' })}.${encode(claims)}`
  const secret = await crypto.subtle.importKey('jwk', JSON.parse(key.private), ALGORITHM, false, ['sign'])
  const mark = await crypto.subtle.sign(ALGORITHM, secret, new TextEncoder().encode(text))
  return `vapid t=${text}.${base64url(new Uint8Array(mark))}, k=${key.public}`
}

/** 返事の番号。つながらなければ 0 */
const ring = (endpoint: string, pass: string) =>
  fetch(endpoint, {
    method: 'POST',
    redirect: 'manual',
    // high: 画面を消して置いてある端末にも、朝のうちに届ける。topic: たまっても、届くのは最後の1通だけ
    headers: { authorization: pass, ttl: String(TTL_SECONDS), urgency: 'high', topic: 'pon-morning' },
  }).then(
    ({ status }) => status,
    () => 0,
  )

/** きのう遊んだ端末に、合図を送る。先に予約を消すので、同じ朝に2通は届かない */
export async function sendMorning(db: D1Database, now: Date) {
  // 日本の朝7時は、世界時ではまだ前の日の22時。だから、世界時の日付が「きのう」になる
  const yesterday = now.toISOString().slice(0, 10)
  await db.prepare('DELETE FROM morning WHERE day < ?').bind(yesterday).run()
  const { results } = await db
    .prepare(
      `DELETE FROM morning WHERE rowid IN (SELECT rowid FROM morning WHERE day = ? ORDER BY random() LIMIT ?)
       RETURNING endpoint`,
    )
    .bind(yesterday, MOST)
    .all<{ endpoint: string }>()
  const pass = await passOf(await keyOf(db), now)
  await Promise.all(
    results.map(async ({ endpoint }) => {
      const status = await ring(endpoint, pass)
      // 404 と 410 は、もう無い宛先
      if ((status >= 200 && status < 300) || status === 404 || status === 410) return
      // 10分後の2回目で、もう一度だけ送る。それでもだめなら、次の朝に消える
      console.error(`朝のお知らせが送れない ${status}`)
      await put(db, endpoint, yesterday)
    }),
  )
}
