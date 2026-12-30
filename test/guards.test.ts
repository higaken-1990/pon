// 決まりを止める仕組み自体のテスト。わざと破ったコードを書き、止まることを確かめる
import { spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  globSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { SECRETS } from '../scripts/private.ts'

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
  const { stopped, output } = lint('src/parts/Ok.tsx', part('bg-redpen slip'))
  expect(output).not.toMatch(/No files found/)
  expect(stopped, output).toBe(false)
})

describe('決まりを破ると止まる', () => {
  test.each([
    ['直書きの色', 'src/parts/A.tsx', part('bg-[#ffd84e]'), 'no-restricted-classes'],
    ['直書きの大きさ', 'src/parts/B.tsx', part('text-[17px]'), 'no-restricted-classes'],
    ['名前のつづり間違い', 'src/parts/C.tsx', part('bg-maim'), 'no-unknown-classes'],
    ['決めていない標準の色', 'src/parts/D.tsx', part('bg-red-500'), 'no-unknown-classes'],
    ['style に直接書く', 'src/parts/E.tsx', part('bg-redpen', " style={{ color: 'red' }}"), 'forbid-dom-props'],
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
    ['HTML を後から差し込む', 'src/parts/j.ts', "document.body.innerHTML = 'a'\n", 'no-restricted-properties'],
    ['文字列をプログラムとして動かす', 'src/parts/k.ts', "export const k = eval('1')\n", 'no-eval'],
    ['文字列からプログラムを作る', 'src/parts/l.ts', "export const l = new Function('return 1')\n", 'no-new-func'],
    [
      'リンクからプログラムを動かす',
      'src/parts/M.tsx',
      'export const M = () => <a href="javascript:alert(\'a\')">あ</a>\n',
      'script-url',
    ],
  ])('%s', (_, file, code, rule) => {
    const { stopped, output } = lint(file, code)
    expect(stopped, output).toBe(true)
    expect(output).toContain(rule)
  })
})

/** ほかの部品の見本の中で見る物。単独では絵にならない */
const SHOWN_IN_OTHERS = ['Arrows.tsx', 'Grain.tsx', 'Ink.tsx', 'ponArt.tsx']
test('どの部品にも見本がある', () => {
  const parts = globSync('src/parts/*.tsx', { cwd: root }).filter((file) => !/\.(stories|test)\./.test(file))
  expect(parts.length).toBeGreaterThan(10)
  const missing = parts
    .filter((file) => !existsSync(join(root, file.replace('.tsx', '.stories.tsx'))))
    .map((file) => basename(file))
  expect(missing.toSorted()).toEqual(SHOWN_IN_OTHERS)
})

/** このリポジトリに入れる全部の字の物 */
const written = () =>
  spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' })
    .stdout.split('\n')
    .filter(
      (file) =>
        file &&
        lstatSync(join(root, file), { throwIfNoEntry: false })?.isFile() &&
        !/\.(woff2|png)$|^package-lock\.json$/.test(file),
    )
    .map((file) => ({ file, text: readFileSync(join(root, file), 'utf8') }))

/** コミットの名義と文と履歴は scripts/private.ts が見る */
describe('公開してはいけない物が無い', () => {
  test.each(SECRETS)('%s', (_, secret) => {
    const files = written()
    expect(files.length).toBeGreaterThan(100)
    expect(files.filter(({ text }) => secret.test(text)).map(({ file }) => file)).toEqual([])
  })
})

describe('GitHub Actions', () => {
  const flows = globSync('.github/workflows/*.yml', { cwd: root }).map((file) => ({
    file,
    text: readFileSync(join(root, file), 'utf8'),
  }))

  test('使う部品は、版ではなく中身（コミット）で固定する', () => {
    const uses = flows.flatMap(({ text }) => [...text.matchAll(/uses: (\S+)/g)].map(([, name]) => name ?? ''))
    expect(uses.length).toBeGreaterThan(4)
    expect(uses.filter((name) => !name.startsWith('./') && !/@[0-9a-f]{40}$/.test(name))).toEqual([])
  })
  test('分けて流しても、npm run check にある物を全部流す', () => {
    const { check }: Record<string, string> = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts
    const runs = [
      ...(flows.find(({ file }) => file.endsWith('check.yml'))?.text.matchAll(/ run: (.*)/g) ?? []),
    ].flatMap(([, run]) => run?.split(' && ') ?? [])
    expect(runs).toEqual(expect.arrayContaining((check ?? '').split(' && ').filter((each) => each !== 'npm test')))
    // テストは種類で分ける。最後の1台は「ほかの台が流した物のほか全部」
    const named = runs.flatMap((run) => {
      const [, name, apart] = run.match(/^npm test -- --project (\w+)(?: --exclude (\S+))?$/) ?? []
      // 外したファイルは、別の台で流す
      if (apart) expect(runs).toContain(`npm test -- --project ${name} ${apart}`)
      return name ?? []
    })
    expect(named).not.toEqual([])
    expect(runs).toContain(`npm test -- ${named.map((name) => `--project '!${name}'`).join(' ')}`)
  })
  test.each(flows)('$file は、初めは読むだけ。外の人の変更では動かさない', ({ text }) => {
    expect(text).toMatch(/^permissions:\n {2}contents: read\n(?=\S)/m)
    expect(text).not.toMatch(/pull_request_target|workflow_run/)
  })
  // 公開と確認用だけが鍵を持つ。鍵は使う手順だけに渡し、外から入れた部品の手順（npm ci など）には見せない
  test('鍵は、決めた場所の決めた手順だけに渡す', () => {
    const holders = flows.flatMap(({ file, text }) => {
      if (!/secrets/.test(text)) return []
      const place = text.match(/^ {4}environment:(?:\n {6}name:)? (\w+)$/m)?.[1]
      const branches = text.match(/branches(?:-ignore)?: .*/)?.[0] ?? '手で押す'
      return [`${basename(file)} ${place} ${branches}`]
    })
    expect(holders.toSorted()).toEqual([
      'back.yml production 手で押す',
      'preview.yml preview branches-ignore: [main]',
      'publish.yml production branches: [main]',
    ])
    for (const { file, text } of flows) {
      if (/environment:(\n {6}name:)? production/.test(text))
        expect(text, file).toMatch(/^ {4}if: github\.ref == 'refs\/heads\/main'$/m)
      for (const line of text.split('\n').filter((each) => /secrets/.test(each)))
        expect(line, file).toMatch(/^ {10}(CLOUDFLARE_API_TOKEN|PON_DB_ID): \$\{\{ secrets\.\1 \}\}$/)
    }
  })
  test('招待リンクは、公開の記録に出さない', () => {
    const makes = flows.flatMap(({ text }) =>
      text.split('\n').filter((line) => /invite(\.mjs| --)(?!.*--stop)/.test(line)),
    )
    expect(makes.length).toBeGreaterThan(0)
    expect(makes.filter((line) => !/> "\$RUNNER_TEMP\/\w+"$/.test(line))).toEqual([])
  })
  test('確認用の鍵では、DB を直接触らない', () => {
    expect(flows.find(({ file }) => file.endsWith('preview.yml'))?.text).not.toMatch(/cf d1/)
  })
})

test('部品は npm の本家からだけ入れ、入れる時に手順を動かさせない', () => {
  const { packages } = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'))
  const from = Object.values<{ resolved?: string; integrity?: string }>(packages).filter(({ resolved }) => resolved)
  expect(from.length).toBeGreaterThan(100)
  const strange = from.filter(
    ({ resolved, integrity }) => !resolved?.startsWith('https://registry.npmjs.org/') || !integrity,
  )
  expect(strange).toEqual([])
  expect(readFileSync(join(root, '.npmrc'), 'utf8')).toMatch(/^ignore-scripts=true$/m)
})

// 手描きの線が字に重なる所は、画面の検査（axe）が「分からない」と言って通すので、色の組で確かめる
describe('字の色が、地の色の上で読める', () => {
  const css = readFileSync(join(root, 'src/design/theme.css'), 'utf8')
  const light = (name: string) => {
    const hex = css.match(new RegExp(`--color-${name}: #([0-9a-f]{6});`))?.[1]
    if (!hex) throw new Error(`${name} が無い`)
    const [r = 0, g = 0, b = 0] = [0, 2, 4]
      .map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
      .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  test.each([
    ['ink', 'paper', 4.5],
    ['lead', 'paper', 4.5],
    ['redpen-deep', 'paper', 4.5],
    ['redpen-deep', 'redpen-soft', 4.5],
    ['paper', 'lead', 4.5],
    ['ink', 'tape', 4.5],
    // 大きい字と線にだけ使う
    ['redpen', 'paper', 3],
  ])('%s を %s の上に', (text, ground, least) => {
    const [dark = 0, bright = 0] = [light(text), light(ground)].toSorted((a, b) => a - b)
    expect((bright + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(least)
  })
})
