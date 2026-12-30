// 公開する物の組み立て。テストの設定は vitest.config.ts
import { execFileSync } from 'node:child_process'
import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'
import { onlyFromHere } from './onlyFromHere.ts'

/** どの版の記録かを見分ける名前。commit の頭7文字 */
const version = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { encoding: 'utf8' }).trim()

export default defineConfig({
  define: { __VERSION__: JSON.stringify(version) },
  // key.html は、招待していない端末に出すページ
  environments: { client: { build: { rolldownOptions: { input: ['index.html', 'key.html'] } } } },
  plugins: [
    onlyFromHere,
    // 手元で動かす時に、AI のために Cloudflare へつなぎに行かせない。GitHub の検査は、ログインせずに動く
    cloudflare({ remoteBindings: false }),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // 自動で差し込むと鍵のページにも入り、招待していない端末がアプリを取り置いてしまう。src/main.tsx で登録する
      injectRegister: false,
      // 字のファイルも持っておかないと、電波が無い時に端末の字になる
      // 鍵のページは取り置かない。覚えてしまうと、招待した後もアプリが開けなくなる
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        // faces/ は Discord が読む物で、アプリでは使わない
        globIgnores: ['key.html', 'faces/*'],
        importScripts: ['morning.js'],
      },
      manifest: {
        name: 'ポンのやらかし',
        short_name: 'ポンのやらかし',
        description: 'まちがえる ポンに べんきょうを おしえる ゲーム',
        lang: 'ja',
        // この値のまま変えない。変わると、ホーム画面に入れてあるアプリが別のアプリとして扱われる
        id: '/index.html',
        start_url: '/index.html',
        display: 'fullscreen',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        icons: [
          { src: 'icon.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
