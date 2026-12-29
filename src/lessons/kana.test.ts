import { expect, test } from 'vitest'
import { forFirstGrade } from './kana'

test('1年生で習わない漢字だけを、読みのとおりのひらがなにする', () => {
  expect(forFirstGrade('数字の 計算')).toBe('すうじの けいさん')
  expect(forFirstGrade('数を 考えた 人')).toBe('かずを かんがえた 人')
  expect(forFirstGrade('書き方の 二行目')).toBe('書きかたの 二ぎょう目')
  expect(forFirstGrade('わる者の 顔')).toBe('わるものの かお')
})
