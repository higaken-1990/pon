// 公開するのと同じ物を組み立てて、配る。E2E の全部のファイルが、この1つを開く
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preview } from 'vite'
import type { TestProject } from 'vitest/node'

declare module 'vitest' {
  export interface ProvidedContext {
    url: string
  }
}

export default async function serve(project: TestProject) {
  const root = join(import.meta.dirname, '..')
  const outDir = mkdtempSync(join(tmpdir(), 'pon-e2e-'))
  // 検査の中で組み立てると開発用の React が入るので、別に動かす
  execFileSync(join(root, 'node_modules/.bin/vite'), ['build', '--outDir', outDir, '--emptyOutDir'], {
    cwd: root,
    env: { ...process.env, NODE_ENV: 'production' },
    stdio: 'pipe',
  })
  const server = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 0 } })
  const [url] = server.resolvedUrls?.local ?? []
  if (!url) throw new Error('配れない')
  project.provide('url', url)
  return async () => {
    await server.close()
    rmSync(outDir, { recursive: true, force: true })
  }
}
