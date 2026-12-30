// 公開してはいけない物が、コミットの名義・文・中身に無いか、履歴の最初から調べる。
// npm run lint と、push の直前（.git/hooks/pre-push）と、GitHub の検査で流れる。push した後では、消しても番号で開けてしまう
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

type Kind = readonly [name: string, pattern: RegExp]

const MAIL = 'メールアドレス'
/** 見つける式そのものが引っかからないように、字を分けて書く */
export const SECRETS: readonly Kind[] = [
  ['鍵', /gh[pousr]_\w{20,}|github_pat_\w{20,}|sk-[\w-]{20,}|AKIA[0-9A-Z]{16}|AIza[\w-]{30,}|xox[abp]-[\w-]{10,}/],
  ['Discord の送り先', /discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]{20,}/],
  ['秘密の鍵のファイル', /-{5}BEGIN [A-Z ]*PRIVATE KEY/],
  [
    MAIL,
    /(?<![\w.+-])(?!noreply@)[\w.+-]+@(?!users\.noreply\.github\.com)(?:[\w-]+\.)+(?:com|jp|net|org|dev|io|app|me|biz|info|co|ai)\b/,
  ],
  ['手元の置き場所', /\/(?:Users|home)\/[a-z][\w.]+\//],
]

const HOW_TO_FIX = `
見つけた場所は git show 番号 で見る。
直し方: 名義は git config user.name と user.email を GitHub の匿名用（番号+名前@users.noreply.github.com）にする。
もう作ったコミットは、後から消すコミットを足しても履歴に残るので、push の前に、そのコミット自体を書き直す。
鍵がもう push されていたら、消すより先に、その鍵を使えなくして作り直す`

const git = (...args: string[]) =>
  execFileSync('git', ['-c', 'core.quotePath=false', ...args], { encoding: 'utf8', maxBuffer: 2 ** 30 })

/** GitHub の匿名用のアドレスで、名前もそこに入っている物と同じ。本名を止める代わりに、これだけを通す */
export const isAnonymous = (name: string, email: string) =>
  (name === 'GitHub' && email === 'noreply@github.com') ||
  /^\d+\+(.+)@users\.noreply\.github\.com$/.exec(email)?.[1] === name

/** この端末だけの、止めたい言葉（本名、会社、本番の DB の番号など）。1行に1つの式。公開の場所には書けない */
function ownWords(): Kind[] {
  const file = git('rev-parse', '--git-path', 'info/private-words').trim()
  if (!existsSync(file)) {
    if (!process.env.CI) console.error(`（${file} が無いので、本名や会社の名前は調べていない）`)
    return []
  }
  const words = readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() && !line.startsWith('#'))
  return words.map((word, index) => [`止めたい言葉の ${index + 1}つ目`, new RegExp(word, 'i')])
}

/** 見つけた所。GitHub の記録は誰でも読めるので、見つけた物そのものは書かない */
function search(from: readonly string[]): string[] {
  if (from.length === 0) return []
  const kinds = [...SECRETS, ...ownWords()]
  // 部品の作者のアドレスが入っている。git に除かせると、これだけを変えたコミットの名義も見なくなる
  const lockKinds = kinds.filter(([name]) => name !== MAIL)
  const format = `--format=%x00${['%h', '%an', '%ae', '%cn', '%ce', '%B', ''].join('%x1f')}`
  return git(
    'log',
    '-p',
    '--no-color',
    '--no-textconv',
    // --default-prefix は、git 2.41 より前には無い
    '--src-prefix=a/',
    '--dst-prefix=b/',
    '--diff-merges=first-parent',
    format,
    ...from,
    '--',
  )
    .split('\0')
    .slice(1)
    .flatMap((commit) => {
      const [start = '', author = '', authorMail = '', committer = '', committerMail = '', message = '', ...diff] =
        commit.split('\x1f')
      // 大きなファイルの後ろの方に \0 があると、ここが中身の切れ端になる
      const id = /^[0-9a-f]+$/.test(start) ? start : '途中に \\0 のあるファイル'
      const found = new Set<string>()
      const look = (text: string, place: string, by: readonly Kind[]) => {
        for (const [name, pattern] of by) if (pattern.test(text)) found.add(`${id} の${place}に、${name}`)
      }
      if (!isAnonymous(author, authorMail) || !isAnonymous(committer, committerMail))
        found.add(`${id} の名義が、匿名用ではない`)
      look(message, '文', kinds)
      let by: readonly Kind[] = kinds
      for (const line of diff.join('\x1f').split('\n')) {
        // 中身の行は必ず +・-・空白で始まるので、見出しと取り違えない。「+++ 」の見出しは、中身と区別できないので使わない
        if (line.startsWith('diff --git ')) {
          look(line, 'ファイルの名前', kinds)
          by = line === 'diff --git a/package-lock.json b/package-lock.json' ? lockKinds : kinds
        } else if (line.startsWith('+')) {
          look(line.slice(1), '中身', by)
        } else if (/^Binary files (?!.* and \/dev\/null differ$|.*\.(?:png|woff2) differ$)/.test(line)) {
          // 絵と字の形のほかは、字として読めない物を入れない
          found.add(`${id} に、中身を調べられないファイル`)
        }
      }
      return [...found]
    })
}

/**
 * push の直前に、この検査を流すようにする。
 * hook をリポジトリの中に置くと、よその人の枝を開いただけで、その中の hook が動く。だから .git の中に写す
 */
function watchPush(): string[] {
  const hooks = join(git('rev-parse', '--git-common-dir').trim(), 'hooks')
  if (git('rev-parse', '--git-path', 'hooks').trim() !== hooks)
    return ['hook の置き場所が変えてあるので、push の前に調べられない。git config --unset core.hooksPath で戻す']
  const hook = join(hooks, 'pre-push')
  if (existsSync(hook) && !readFileSync(hook, 'utf8').includes('private.ts'))
    return [`${hook} に別の hook があるので、push の前に調べられない`]
  mkdirSync(hooks, { recursive: true })
  copyFileSync(fileURLToPath(import.meta.url), join(hooks, 'private.ts'))
  writeFileSync(hook, '#!/bin/sh\nexec node "$(dirname "$0")/private.ts" --push\n', { mode: 0o755 })
  return []
}

function check(): string[] {
  if (process.argv.includes('--push')) {
    // 1行に「手元の枝 番号 送り先の枝 番号」。枝を消す時は、番号が 0 だけになる
    const ids = readFileSync(0, 'utf8')
      .split('\n')
      .map((line) => line.split(' ')[1] ?? '')
      .filter((id) => /[1-9a-f]/.test(id))
    // 説明つきのタグには、別の名義と文が付く。使っていないので、調べずに断る
    if (ids.some((id) => git('cat-file', '-t', id).trim() !== 'commit')) return ['説明つきのタグは、調べられない']
    return search(ids)
  }
  if (git('rev-parse', '--is-shallow-repository').trim() === 'true') return ['履歴が途中までしか無いので、調べられない']
  if (process.env.CI) return search(['HEAD'])
  const [, name = '', email = ''] = /^(.*) <(.*)> /.exec(git('var', 'GIT_AUTHOR_IDENT')) ?? []
  const now = isAnonymous(name, email) ? [] : ['これから作るコミットの名義が、匿名用ではない']
  return [...watchPush(), ...now, ...search(['HEAD'])]
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const found = check()
  if (found.length > 0) {
    console.error(`公開してはいけない物がある\n${found.map((each) => `- ${each}`).join('\n')}\n${HOW_TO_FIX}`)
    process.exitCode = 1
  }
}
