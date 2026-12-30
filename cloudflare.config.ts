// Cloudflare に置く物の設定。本番は pon、マージ前の確認用は pon-preview と、Worker も DB も分ける。
// 確認用の鍵で本番を書き換えられないように、本番の DB の番号はここに書かず、公開する時だけ受け取る
import { bindings, defineConfig, triggers } from 'cf/config'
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
      // 画面の鍵をかけるため、Worker を先に動かす。/assets/ の下（名前に中身の印が付くプログラムや字）は画面ではないので、
      // 動かさずに配り、無料の枠を使わない
      assets: { runWorkerFirst: ['/*', '!/assets/*'] },
      ...(!isPreview && PON_DOMAIN && { domains: [PON_DOMAIN] }),
      // 本番は自分のドメインだけで開く。確認用は workers.dev の URL で開く
      workersDev: isPreview,
      // 日本の朝7時（世界時の22時）に、朝のお知らせを送る。送れなかった分は7時10分にもう一度
      ...(!isPreview && { triggers: [triggers.scheduled({ schedule: '0,10 22 * * *' })] }),
      // エラーだけを残す。呼び出しごとの記録には、送り主の番号（IP アドレス）が入る
      observability: { enabled: true, logs: { invocationLogs: false } },
      env: {
        // 「/きゃろ」に答える AI。手元では動かない（vite.config.ts）
        AI: bindings.ai(),
        ASSETS: bindings.assets(),
        DB: bindings.d1({ name, id: PON_DB_ID }),
        LIMIT: bindings.rateLimit({ namespace: isPreview ? '1002' : '1001', simple: { limit: 20, period: 60 } }),
      },
    },
  }
})
