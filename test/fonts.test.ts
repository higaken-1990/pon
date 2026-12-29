import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { charsInSource } from '../scripts/chars.mjs'

const root = new URL('..', import.meta.url).pathname

test('画面に出る字が、全部字のファイルに入っている', () => {
  const inFont = readFileSync(`${root}src/design/fonts/chars.txt`, 'utf8')
  const missing = charsInSource(root).filter((char) => !inFont.includes(char))
  expect(missing, '足りない字がある。npm run fonts で作り直す').toEqual([])
})
