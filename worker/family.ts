// 招待した端末だけができること。宿題の紙を、招待した人の Discord に送る

const COOKIE = '__Host-pon'
/** 招待リンクを使える日数 */
const INVITE_DAYS = 7
/** Chrome が Cookie を残す、いちばん長い日数。送るたびに延びる */
const COOKIE_SECONDS = 400 * 24 * 60 * 60
/** 紙は1枚で1MBほど */
export const MOST_PDF_BYTES = 5_000_000
const DISCORD_MS = 20_000

export const hash = async (text: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')

// HttpOnly: 画面のプログラムからも読めない。Lax: よそのページから送らせても付かない
export const cookieFor = (token: string) =>
  `${COOKIE}=${token}; Path=/; Max-Age=${COOKIE_SECONDS}; Secure; HttpOnly; SameSite=Lax`

const withCookie = (token: string) => new Response(null, { status: 204, headers: { 'set-cookie': cookieFor(token) } })

/** 招待リンクの合言葉を、端末の印に替える。1度しか使えない */
export async function join(value: unknown, db: D1Database): Promise<Response> {
  const code: unknown = typeof value === 'object' && value !== null ? Reflect.get(value, 'code') : null
  if (typeof code !== 'string' || !/^[\w-]{43}$/.test(code)) return new Response(null, { status: 400 })
  const token = crypto.randomUUID() + crypto.randomUUID()
  const joined = await db
    .prepare(`UPDATE member SET invite = NULL, token = ? WHERE invite = ? AND made >= date('now', ?) RETURNING name`)
    .bind(await hash(token), await hash(code), `-${INVITE_DAYS} days`)
    .first()
  return joined ? withCookie(token) : new Response(null, { status: 403 })
}

/** 招待した端末。name は、招待した人が付けた呼び名 */
type Member = { name: string; token: string }

export async function memberOf(request: Request, db: D1Database): Promise<Member | null> {
  const token = request.headers.get('cookie')?.match(new RegExp(`(?:^|; )${COOKIE}=([\\w-]+)`))?.[1]
  if (!token) return null
  const found = await db
    .prepare('SELECT name FROM member WHERE token = ?')
    .bind(await hash(token))
    .first<{ name: string }>()
  return found && { name: found.name, token }
}

const isPdf = async (body: Blob) => (await body.slice(0, 5).text()) === '%PDF-'

/** 紙の PDF（src/scenes/homework/pdf.ts）に入っている JPEG を、そのまま切り出す。Discord は、PDF の中身を見せない */
async function pictureIn(pdf: Blob): Promise<Blob | null> {
  // 絵の手前は英数字だけなので、文字の場所とバイトの場所がそろう
  const found = (await pdf.slice(0, 1000).text()).match(/\/DCTDecode\/Length (\d+)>>stream\n/)
  if (!found) return null
  const from = (found.index ?? 0) + found[0].length
  return pdf.slice(from, from + Number(found[1]))
}

/** 家族の Discord に送る。返事の番号を返し、返事が無ければ 0、送り先が無ければ null */
export async function postToDiscord(db: D1Database, body: FormData | string): Promise<number | null> {
  const place = await db.prepare('SELECT url FROM discord').first<{ url: string }>()
  if (!place) return null
  // wait: Discord に残ったことを確かめてから返事をもらう
  return fetch(`${place.url}?wait=true`, {
    method: 'POST',
    headers: {
      // Workers は名乗らずに送る。Discord は、名乗らない相手を断ることがある
      'user-agent': 'pon (https://higaken-1990.github.io/pon/, 1.0)',
      ...(typeof body === 'string' && { 'content-type': 'application/json' }),
    },
    body,
    signal: AbortSignal.timeout(DISCORD_MS),
  }).then(
    ({ status }) => status,
    () => 0,
  )
}

/** Discord の決まりの番号。リンクの中身を出さない */
const NO_PREVIEW = 4

/** ポンの名前と顔で、家族の Discord に話す。返事の番号は postToDiscord と同じ */
export async function sayAsPon(db: D1Database, content: string) {
  const place = await db.prepare('SELECT face FROM discord').first<{ face: string | null }>()
  const says = {
    username: 'ポン',
    ...(place?.face && { avatar_url: place.face }),
    content,
    allowed_mentions: { parse: [] },
    flags: NO_PREVIEW,
  }
  return postToDiscord(db, JSON.stringify(says))
}

/**
 * 紙を Discord に送る。何人分も届くので、だれの紙かを頭に書く。言葉とファイルの名前はここで作り、端末からは日付しか受け取らない。
 * 503 は、送り先が無いか、消されている。502 は、断られた。504 は、返事が無く、届いたかどうか分からない
 */
export async function sendSheet(day: string | null, body: Blob, member: Member, db: D1Database): Promise<Response> {
  const [, month, date] = day?.match(/^\d{4}-(\d\d)-(\d\d)$/) ?? []
  if (!month || !date || !(await isPdf(body))) return new Response(null, { status: 400 })
  const form = new FormData()
  form.set(
    'payload_json',
    JSON.stringify({
      content: `${member.name}の ${Number(month)}月${Number(date)}日の 宿題の紙です。`,
      allowed_mentions: { parse: [] },
    }),
  )
  form.set('files[0]', new File([body], `pon-${day}.pdf`, { type: 'application/pdf' }))
  const picture = await pictureIn(body)
  if (picture) form.set('files[1]', new File([picture], `pon-${day}.jpg`, { type: 'image/jpeg' }))
  const status = await postToDiscord(db, form)
  if (status === 200) return withCookie(member.token)
  if (status === 0) return new Response(null, { status: 504 })
  return new Response(null, { status: status === null || status === 401 || status === 404 ? 503 : 502 })
}
