// 公開してはいけない物が、コミットの名義・文・中身に無いか、履歴の最初から調べる。
// npm run lint と、push の直前（.githooks/pre-push）と、GitHub の検査で流れる。push した後では、消しても番号で開けてしまう
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

type Kind = readonly [name: string, pattern: RegExp]

/** 見つける式そのものが引っかからないように、字を分けて書く */
export const SECRETS: readonly Kind[] = [
  ['鍵', /gh[pousr]_\w{20,}|github_pat_\w{20,}|sk-[\w-]{20,}|AKIA[0-9A-Z]{16}|AIza[\w-]{30,}|xox[abp]-[\w-]{10,}/],
  ['秘密の鍵のファイル', /-{5}BEGIN [A-Z ]*PRIVATE KEY/],
  [
    'メールアドレス',
    /(?<![\w.+-])(?!noreply@)[\w.+-]+@(?!users\.noreply\.github\.com)(?:[\w-]+\.)+(?:com|jp|net|org|dev|io|app|me|biz|info|co|ai)\b/,
  ],
  ['手元の置き場所', /\/(?:Users|home)\/[a-z][\w.]+\//],
]

const HOW_TO_FIX = `
直し方: 名義は git config user.name と user.email を GitHub の匿名用（番号+名前@users.noreply.github.com）にする。
もう作ったコミットは、後から消すコミットを足しても履歴に残るので、push の前に、そのコミット自体を書き直す。
鍵がもう push されていたら、消すより先に、その鍵を使えなくして作り直す`

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 2 ** 30 })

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
  const format = `--format=%x00${['%h', '%an', '%ae', '%cn', '%ce', '%B', ''].join('%x1f')}`
  const log = git('log', '-p', '--no-color', '--diff-merges=first-parent', format, ...from, '--')
  return log
    .split('\0')
    .slice(1)
    .flatMap((commit) => {
      const [id, author = '', authorMail = '', committer = '', committerMail = '', message = '', ...diff] =
        commit.split('\x1f')
      const found = new Set<string>()
      const look = (text: string, place: string) => {
        for (const [name, pattern] of kinds) if (pattern.test(text)) found.add(`${id} の${place}に、${name}`)
      }
      if (!isAnonymous(author, authorMail) || !isAnonymous(committer, committerMail))
        found.add(`${id} の名義が、匿名用ではない`)
      look(message, '文')
      let file = ''
      for (const line of diff.join('\x1f').split('\n')) {
        if (line.startsWith('+++ ')) file = line.slice(6)
        // 部品の作者のアドレスが入っている。git に除かせると、これだけを変えたコミットの名義も見なくなる
        if (line.startsWith('+') && file !== 'package-lock.json') look(line.slice(1), `中身（${file}）`)
      }
      return [...found]
    })
}

function check(): string[] {
  if (process.argv.includes('--push')) {
    // 1行に「手元の枝 番号 送り先の枝 番号」。枝を消す時は、番号が 0 だけになる
    const ids = readFileSync(0, 'utf8')
      .split('\n')
      .map((line) => line.split(' ')[1] ?? '')
    return search(ids.filter((id) => /[1-9a-f]/.test(id)))
  }
  if (git('rev-parse', '--is-shallow-repository').trim() === 'true') return ['履歴が途中までしか無いので、調べられない']
  if (process.env.CI) return search(['HEAD'])
  git('config', 'core.hooksPath', '.githooks')
  const [, name = '', email = ''] = /^(.*) <(.*)> /.exec(git('var', 'GIT_AUTHOR_IDENT')) ?? []
  const now = isAnonymous(name, email) ? [] : ['これから作るコミットの名義が、匿名用ではない']
  return [...now, ...search(['HEAD'])]
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const found = check()
  if (found.length > 0) {
    console.error(`公開してはいけない物がある\n${found.map((each) => `- ${each}`).join('\n')}\n${HOW_TO_FIX}`)
    process.exitCode = 1
  }
}
