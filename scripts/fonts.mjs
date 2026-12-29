// 使う字だけを入れた、小さい字のファイルを作る。電波が無くても同じ字で遊べるように、アプリの中に持つ
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import subsetFont from 'subset-font'
import KANJI from '../test/kanji.json' with { type: 'json' }
import { charsInSource } from './chars.mjs'

const root = new URL('..', import.meta.url).pathname
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i))
// 問題を足すたびに作り直さなくて済むように、3年生までの漢字とかなは全部入れておく
const chars = new Set([
  ...range(0x20, 0x7e),
  ...range(0x3041, 0x3096),
  ...range(0x30a1, 0x30fc),
  ...Object.values(KANJI).join(''),
  ...charsInSource(root),
])

const FONTS = [
  ['klee-one', '600SemiBold/KleeOne_600SemiBold.ttf'],
  ['yomogi', '400Regular/Yomogi_400Regular.ttf'],
  ['yusei-magic', '400Regular/YuseiMagic_400Regular.ttf'],
]
for (const [name, file] of FONTS) {
  const from = `${root}node_modules/@expo-google-fonts/${name}`
  const to = `${root}src/design/fonts/${name}`
  const font = await subsetFont(readFileSync(`${from}/${file}`), [...chars].join(''), { targetFormat: 'woff2' })
  writeFileSync(`${to}.woff2`, font)
  copyFileSync(`${from}/LICENSE_FONT`, `${to}.LICENSE.txt`)
  console.log(name, Math.round(font.length / 1024), 'KB')
}
writeFileSync(`${root}src/design/fonts/chars.txt`, [...chars].toSorted().join('') + '\n')
