// 公開するのと同じ物を組み立てて、受け口と DB ごと手元で動かす。E2E の全部のファイルが、この1つを開く。
// PON_URL があれば、組み立てずに本物の公開版を開く（公開した直後の確かめ）
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import type { TestProject } from 'vitest/node'

declare module 'vitest' {
  export interface ProvidedContext {
    url: string
  }
}

const root = join(import.meta.dirname, '..')
const { VITEST: _, NODE_ENV: __, FORCE_COLOR: ___, ...rest } = process.env
// 検査の中で組み立てると開発用の React が入るので、別に動かす
const run = (command: string, args: readonly string[]) =>
  spawn(join(root, 'node_modules/.bin', command), args, {
    cwd: root,
    env: { ...rest, NODE_ENV: 'production', CF_SEND_TELEMETRY: 'false', CI: '1', NO_COLOR: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  })

async function finish(command: string, args: readonly string[]) {
  const child = run(command, args)
  let output = ''
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => (output += String(chunk)))
  const [code] = await once(child, 'close')
  if (code !== 0) throw new Error(`${command} ${args.join(' ')}\n${output}`)
}

export default async function serve(project: TestProject) {
  const live = process.env.PON_URL
  if (live) {
    project.provide('url', live)
    return
  }
  await finish('cf', ['build'])
  await finish('cf', ['d1', 'migrations', 'apply', '00000000-0000-4000-8000-000000000000', '--local'])
  const server = run('vite', ['preview', '--port', '0'])
  const url = await new Promise<string>((resolve, reject) => {
    let output = ''
    const read = (chunk: unknown) => {
      output += String(chunk)
      const [found] = output.match(/http:\/\/localhost:\d+\//) ?? []
      if (found) resolve(found)
    }
    server.stdout.on('data', read)
    server.stderr.on('data', read)
    server.once('close', () => reject(new Error(`配れない\n${output}`)))
    // 待ち続けて、GitHub の時間を使い切らないように
    setTimeout(() => reject(new Error(`配り始めない\n${output}`)), 60_000).unref()
  })
  project.provide('url', url)
  return async () => {
    server.kill()
    await once(server, 'close')
  }
}
