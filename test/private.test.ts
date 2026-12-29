// 公開してはいけない物が、push の前に止まること。使い捨ての git の中で、わざと漏らして確かめる
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'

const root = join(import.meta.dirname, '..')
const ME = { name: 'pon-maker', email: '123+pon-maker@users.noreply.github.com' }
/** 検査そのものに引っかからないように、分けて書く */
const MAIL = ['taro', 'example.com'].join('@')
const KEY = `ghp_${'a1'.repeat(12)}`

let dir: string
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'pon-private-'))
  cpSync(join(root, 'scripts/private.ts'), join(dir, 'repo/scripts/private.ts'))
  cpSync(join(root, '.githooks'), join(dir, 'repo/.githooks'), { recursive: true })
  git('init', '-q', '-b', 'main')
  be(ME)
  commit('はじめ')
  spawnSync('git', ['init', '-q', '--bare', join(dir, 'github')])
  git('remote', 'add', 'origin', join(dir, 'github'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

/** 手元の設定（本当の名前やアドレス）を、テストに混ぜない */
const env = { PATH: process.env.PATH, HOME: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' }
function run(command: string, args: readonly string[], more = {}) {
  const { status, stdout, stderr } = spawnSync(command, args, {
    cwd: join(dir, 'repo'),
    env: { ...env, ...more },
    encoding: 'utf8',
  })
  return { ok: status === 0, output: stdout + stderr }
}
const git = (...args: string[]) => run('git', args)
const lint = (more = {}) => run(process.execPath, ['scripts/private.ts'], more)
const be = ({ name, email }: typeof ME) => {
  git('config', 'user.name', name)
  git('config', 'user.email', email)
}
const write = (file: string, text: string) => writeFileSync(join(dir, 'repo', file), text)
function commit(message: string, ...more: string[]) {
  git('add', '-A')
  const { ok, output } = git('commit', '-q', '--allow-empty', '-m', message, ...more)
  if (!ok) throw new Error(output)
}

test('匿名用の名義と、道具の名前と、部品の作者のアドレスだけなら止めない', () => {
  write('package-lock.json', MAIL)
  commit('直す\n\nCo-Authored-By: Claude <noreply@anthropic.com>')
  const { ok, output } = lint()
  expect(output).not.toMatch(/公開してはいけない/)
  expect(ok, output).toBe(true)
  expect(git('push', 'origin', 'main').ok).toBe(true)
})

const leaks: [string, () => void, RegExp][] = [
  ['本物のアドレスの名義', () => commit('x', `--author=pon-maker <${MAIL}>`), /名義が、匿名用ではない/],
  ['本名の名義', () => commit('x', `--author=Taro Yamada <${ME.email}>`), /名義が、匿名用ではない/],
  [
    'コミットした人だけが本物',
    () => {
      be({ ...ME, email: MAIL })
      commit('x', `--author=${ME.name} <${ME.email}>`)
      be(ME)
    },
    /名義が、匿名用ではない/,
  ],
  [
    '部品の一覧だけを変えたコミットの名義',
    () => {
      write('package-lock.json', MAIL)
      commit('x', `--author=pon-maker <${MAIL}>`)
    },
    /名義が、匿名用ではない/,
  ],
  ['コミットの文', () => commit(`${MAIL} に聞いた`), /文に、メールアドレス/],
  [
    '後のコミットで消した鍵',
    () => {
      write('memo.txt', KEY)
      commit('足す')
      write('memo.txt', '')
      commit('消す')
    },
    /中身（memo\.txt）に、鍵/,
  ],
  [
    'この端末だけの、止めたい言葉',
    () => {
      mkdirSync(join(dir, 'repo/.git/info'), { recursive: true })
      write('.git/info/private-words', '# 説明\nやまだ\n')
      write('memo.txt', 'やまだの家')
      commit('x')
    },
    /中身（memo\.txt）に、止めたい言葉の 1つ目/,
  ],
]
describe('漏れる物があれば、lint も push も止まる。見つけた物そのものは書かない', () => {
  test.each(leaks)('%s', (_, leak, reason) => {
    expect(lint().ok, '初めは通り、push の前に見る印も付く').toBe(true)
    leak()
    const { ok, output } = lint()
    expect(ok).toBe(false)
    expect(output).toMatch(reason)
    for (const secret of [MAIL, KEY, 'やまだ', 'Yamada']) expect(output).not.toContain(secret)

    const pushed = git('push', 'origin', 'main')
    expect(pushed.ok).toBe(false)
    expect(pushed.output).toMatch(reason)
    expect(git('ls-remote', 'origin').output).toBe('')
  })
})

test('今いない枝を push しても見る。枝を消すのは止めない', () => {
  lint()
  git('switch', '-q', '-c', 'other')
  git('push', 'origin', 'other')
  commit('x', `--author=pon-maker <${MAIL}>`)
  git('switch', '-q', 'main')
  expect(git('push', 'origin', 'other').ok).toBe(false)
  expect(git('push', 'origin', 'main').ok).toBe(true)
  expect(git('push', 'origin', ':other').ok).toBe(true)
})

test('コミットを作る前でも、名義が匿名用でなければ lint で止まる', () => {
  be({ ...ME, email: MAIL })
  expect(lint().output).toMatch(/これから作るコミットの名義/)
  expect(lint({ CI: '1' }).ok, 'GitHub の機械はコミットを作らないので、履歴だけを見る').toBe(true)
})

test('履歴が途中までしか無い時は、調べたことにしない', () => {
  commit('2つ目')
  git('push', 'origin', 'main')
  spawnSync('git', ['clone', '-q', '--depth', '1', `file://${join(dir, 'github')}`, join(dir, 'shallow')])
  const { status, stderr } = spawnSync(process.execPath, ['scripts/private.ts'], {
    cwd: join(dir, 'shallow'),
    env: { ...env, CI: '1' },
    encoding: 'utf8',
  })
  expect(stderr).toMatch(/履歴が途中までしか無い/)
  expect(status).toBe(1)
})
