// 画面に出る字を、ソースから全部集める。字の形のファイルに入れる字と、足りているかのテストが同じものを使う
import { globSync, readFileSync } from 'node:fs'

// 絵文字は端末の字で出す
const EMOJI = /\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200D|\uFE0F/u

export function charsInSource(root) {
  const files = globSync('{src,moving}/**/*.{ts,tsx}', { cwd: root }).filter((file) => !/\.(test|stories)\./.test(file))
  const text = files.map((file) => readFileSync(`${root}/${file}`, 'utf8')).join('')
  return [...new Set(text)].filter((char) => char > '~' && !EMOJI.test(char)).toSorted()
}
