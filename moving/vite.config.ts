// 前の URL（GitHub Pages の /pon/）に置く、ひっこしの お知らせの組み立て
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'
import { onlyFromHere } from '../onlyFromHere.ts'

if (!process.env.VITE_PON_URL?.startsWith('https://') && !process.env.VITE_PON_URL?.startsWith('http://localhost:'))
  throw new Error('VITE_PON_URL に、新しい URL を入れる')

export default defineConfig({
  root: import.meta.dirname,
  base: '/pon/',
  publicDir: '../public',
  build: { outDir: '../dist/moving', emptyOutDir: true },
  plugins: [
    onlyFromHere,
    react(),
    tailwindcss(),
    // 端末に残っている前の版の仕組みを片付ける。片付けないと、前の版が開き続ける
    VitePWA({ selfDestroying: true, injectRegister: false, manifest: false }),
  ],
})
