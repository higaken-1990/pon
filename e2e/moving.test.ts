// 前の URL に置く、ひっこしの お知らせ。押すと、新しい URL で続きから遊べること
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preview, type PreviewServer } from 'vite'
import { afterAll, beforeAll, expect, inject, test } from 'vitest'
import { sitDown, useBrowser } from './child'
import { lookOver } from './look'

const oldSave = readFileSync(join(import.meta.dirname, 'saveFromOldVersion.json'), 'utf8')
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
  const child = await sitDown({ size: { width, height }, save: oldSave, from })
  const { page } = child
  expect(await lookOver(page)).toEqual([])
  await page.getByRole('button', { name: 'あたらしい ポンへ' }).click()
  await page.getByRole('button', { name: '3年生コースの ポンずかん' }).getByText('2/19').waitFor()
  expect(page.url()).toBe(inject('url'))
  expect((await child.saved())['3']).toMatchObject({ saved: JSON.parse(oldSave)['3'].saved })
  await page.goto(from)
  expect(await page.evaluate(() => localStorage.getItem('pon')), '前の記録は残す').toBe(oldSave)
  await child.leave()
})
