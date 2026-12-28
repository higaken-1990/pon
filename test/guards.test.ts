// 決まりを止める仕組み自体のテスト。わざと破ったコードを書き、止まることを確かめる
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

const root = join(import.meta.dirname, '..')
let dir: string

beforeAll(() => {
  mkdirSync(join(root, '.guards'), { recursive: true })
  dir = mkdtempSync(join(root, '.guards/run-'))
  cpSync(join(root, '.oxlintrc.json'), join(dir, '.oxlintrc.json'))
  cpSync(join(root, 'src/design'), join(dir, 'src/design'), { recursive: true })
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))

function lint(file: string, code: string) {
  const path = join(dir, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, code)
  const result = spawnSync(join(root, 'node_modules/.bin/oxlint'), ['--no-ignore', file], {
    cwd: dir,
    encoding: 'utf8',
  })
  return { stopped: result.status !== 0, output: result.stdout + result.stderr }
}
const part = (className: string, extra = '') =>
  `const classNames = { main: '${className}' }\nexport const Part = () => <p className={classNames.main}${extra}>あ</p>\n`

test('決まりどおりのコードは止めない', () => {
  const { stopped, output } = lint('src/parts/Ok.tsx', part('bg-main text-body'))
  expect(output).not.toMatch(/No files found/)
  expect(stopped, output).toBe(false)
})

describe('決まりを破ると止まる', () => {
  test.each([
    ['直書きの色', 'src/parts/A.tsx', part('bg-[#ffd84e]'), 'no-restricted-classes'],
    ['直書きの大きさ', 'src/parts/B.tsx', part('text-[17px]'), 'no-restricted-classes'],
    ['名前のつづり間違い', 'src/parts/C.tsx', part('bg-maim'), 'no-unknown-classes'],
    ['決めていない標準の色', 'src/parts/D.tsx', part('bg-red-500'), 'no-unknown-classes'],
    ['style に直接書く', 'src/parts/E.tsx', part('bg-main', " style={{ color: 'red' }}"), 'forbid-dom-props'],
    [
      '問題が画面を使う',
      'src/lessons/f.ts',
      "import { x } from '../parts/x'\nexport const f = x\n",
      'no-restricted-imports',
    ],
    [
      '進行が React を使う',
      'src/game/g.ts',
      "import { useState } from 'react'\nexport const g = useState\n",
      'no-restricted-imports',
    ],
    [
      '部品が画面を使う',
      'src/parts/h.ts',
      "import { x } from '../scenes/x'\nexport const h = x\n",
      'no-restricted-imports',
    ],
    [
      'HTML を直接入れる',
      'src/parts/I.tsx',
      "export const I = () => <p dangerouslySetInnerHTML={{ __html: 'a' }} />\n",
      'no-danger',
    ],
  ])('%s', (_, file, code, rule) => {
    const { stopped, output } = lint(file, code)
    expect(stopped, output).toBe(true)
    expect(output).toContain(rule)
  })
})
