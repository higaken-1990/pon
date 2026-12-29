// Cloudflare に置く物の設定。本番は pon、マージ前の確認用は pon-preview と、Worker も DB も分ける。
// 確認用の鍵で本番を書き換えられないように、本番の DB の番号はここに書かず、公開する時だけ受け取る
import { bindings, defineConfig } from 'cf/config'
import * as entrypoint from './worker/index.ts' with { type: 'cf-worker' }

/** 手元だけの DB。本物には無い番号 */
const LOCAL_DB = '00000000-0000-4000-8000-000000000000'
const { PON_DB_ID = LOCAL_DB, PON_DOMAIN } = process.env

export default defineConfig(({ isPreview }) => {
  const name = isPreview ? 'pon-preview' : 'pon'
  return {
    worker: {
      name,
      entrypoint,
      compatibilityDate: '2026-12-28',
      // 画面のファイルは Worker を動かさずに配る。無料の枠を使うのは受け口だけ
      assets: { runWorkerFirst: ['/api/*'] },
      ...(!isPreview && PON_DOMAIN && { domains: [PON_DOMAIN] }),
      // 本番は自分のドメインだけで開く。確認用は workers.dev の URL で開く
      workersDev: isPreview,
      // エラーだけを残す。呼び出しごとの記録には、送り主の番号（IP アドレス）が入る
      observability: { enabled: true, logs: { invocationLogs: false } },
      env: {
        DB: bindings.d1({ name, id: PON_DB_ID }),
        LIMIT: bindings.rateLimit({ namespace: isPreview ? '1002' : '1001', simple: { limit: 20, period: 60 } }),
      },
    },
  }
})
