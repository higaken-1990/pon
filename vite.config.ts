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
  plugins: [
    onlyFromHere,
    cloudflare(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // 字のファイルも持っておかないと、電波が無い時に端末の字になる
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg}'], importScripts: ['morning.js'] },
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
