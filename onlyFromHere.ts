import type { Plugin } from 'vite'

/**
 * 自分の置き場の物しか読まず、どこへも送らないように、ブラウザに止めてもらう。
 * 外の部品に悪い物が混ざっても、遊んでいる子の端末から情報が出ない。開発中は vite の仕組みが止まるので付けない
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')
export const onlyFromHere: Plugin = {
  name: 'only-from-here',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
      injectTo: 'head-prepend',
    },
    { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' },
  ],
}
