// 画面は、招待した端末だけが開ける。ほかの端末には、招待リンクを受けるページ（key.html）を返す。
// 鍵をかけるのは画面だけ。プログラムや絵は誰にでも配る（このリポジトリは公開されていて、隠す物ではない）
import { cookieFor, memberOf } from './family'

/** 画面のアドレス。名前に拡張子のあるファイルは、画面ではない */
const isPage = (pathname: string) => pathname.endsWith('.html') || !/\.\w+$/.test(pathname)

/** 開発用のサーバー（npm run dev）。手元には招待を作る道具が無いので、鍵をかけない。組み立てた物では必ずかかる */
const developing = (import.meta as { env?: { MODE: string } }).env?.MODE === 'development'

export async function serve(request: Request, db: D1Database, assets: Fetcher): Promise<Response> {
  const { pathname } = new URL(request.url)
  // empty は、Service Worker が取り置くために頼んできた印。ここを断ると、前の版で遊んでいる端末が、
  // 招待されるまで新しい版を受け取れず、招待リンクを読めないままになる
  if (developing || !isPage(pathname) || request.headers.get('sec-fetch-dest') === 'empty') return assets.fetch(request)
  const member = await memberOf(request, db)
  if (!member) {
    const { body, headers } = await assets.fetch(new Request(new URL('/key', request.url)))
    const kept = new Headers(headers)
    kept.set('cache-control', 'no-store')
    kept.delete('etag')
    // 200 で返すと、Service Worker がアプリの代わりに覚えてしまう
    return new Response(body, { status: 401, headers: kept })
  }
  const page = await assets.fetch(request)
  const renewed = new Response(page.body, page)
  renewed.headers.append('set-cookie', cookieFor(member.token))
  return renewed
}
