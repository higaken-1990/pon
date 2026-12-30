// 招待した端末かどうか。招待を受けて、宿題の紙を、招待した人の Discord に送る
const STORAGE_KEY = 'pon-family'
const TRIES = 3
const REST_MS = 3000
const GIVE_UP_MS = 30_000

/** 招待を受けた端末か。本物の印は Cookie にあり、画面からは読めないので、受けたことだけを覚える */
export function isMember(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null
  } catch {
    return false
  }
}

const post = (path: string, type: string, body: BodyInit) =>
  fetch(path, {
    method: 'POST',
    headers: { 'content-type': type },
    body,
    signal: AbortSignal.timeout(GIVE_UP_MS),
  }).then(
    ({ status }) => status,
    () => 0,
  )

/** 招待リンクの合言葉。サーバーの記録に残らないよう、# の後ろにある */
export const inviteIn = (hash: string) => hash.match(/^#join=([\w-]+)$/)?.[1] ?? null

/** used: もう使えないリンク ／ later: 届かなかった */
export type Joined = 'joined' | 'used' | 'later'
export async function join(code: string): Promise<Joined> {
  const status = await post('/api/join', 'application/json', JSON.stringify({ code }))
  if (status === 204) {
    localStorage.setItem(STORAGE_KEY, '1')
    return 'joined'
  }
  return status === 403 || status === 400 ? 'used' : 'later'
}

/** never: 何度送っても届かない（招待が取り消された、送り先が無い）／ later: 後でなら届くかもしれない */
export type Sent = 'sent' | 'never' | 'later'
export async function sendSheet(pdf: Blob, day: string): Promise<Sent> {
  for (let time = 1; ; time++) {
    const status = await post(`/api/sheet?day=${day}`, 'application/pdf', pdf)
    if (status === 204) return 'sent'
    if (status === 401) localStorage.removeItem(STORAGE_KEY)
    if ([400, 401, 413, 503].includes(status)) return 'never'
    // 混んでいて断られた時だけ、少し待って送り直す。返事が無い時は、届いているかもしれないので、続けては送らない
    if (time === TRIES || ![429, 502].includes(status)) return 'later'
    await new Promise((resolve) => setTimeout(resolve, REST_MS))
  }
}
