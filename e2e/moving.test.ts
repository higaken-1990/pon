// 前の URL に置く、ひっこしの お知らせ。押すと、新しい URL で最初から遊べること
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preview, type PreviewServer } from 'vite'
import { afterAll, beforeAll, expect, inject, test } from 'vitest'
import { sitDown, useBrowser } from './child'
import { lookOver } from './look'

const root = join(import.meta.dirname, '..')
const outDir = mkdtempSync(join(tmpdir(), 'pon-moving-'))
let server: PreviewServer

useBrowser()
beforeAll(async () => {
  execFileSync(join(root, 'node_modules/.bin/vite'), ['build', 'moving', '--outDir', outDir, '--emptyOutDir'], {
    cwd: root,
    env: { ...process.env, NODE_ENV: 'production', VITE_PON_URL: inject('url') },
    stdio: 'pipe',
  })
  server = await preview({
    configFile: false,
    root,
    base: '/pon/',
    logLevel: 'error',
    build: { outDir },
    preview: { port: 0 },
  })
}, 60_000)
afterAll(async () => {
  await server.close()
  rmSync(outDir, { recursive: true, force: true })
})

test.concurrent.for([
  ['タブレットの縦', 800, 1180],
  ['タブレットの横', 1180, 760],
  ['小さいスマホ', 360, 640],
] as const)('%s', async ([, width, height]) => {
  const [from = ''] = server.resolvedUrls?.local ?? []
  const child = await sitDown({ size: { width, height }, from })
  const { page } = child
  expect(await lookOver(page)).toEqual([])
  await page.getByRole('button', { name: 'あたらしい ポンへ' }).click()
  await page.getByRole('button', { name: /^3年生コース 3年生で/ }).waitFor()
  expect(page.url()).toBe(inject('url'))
  await child.leave()
})
