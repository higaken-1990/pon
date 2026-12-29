import { expect, test } from 'vitest'
import { seeded } from '../../../test/seeded'
import { memoQuestion } from './listening'
import { BODY_PARTS, COLORS, COUNTS, FEW_COUNTS, FOODS, LETTERS, MOODS, NAMES, SHAPES, SPORTS } from './words'

const TABLES = { BODY_PARTS, COLORS, COUNTS, FEW_COUNTS, FOODS, LETTERS, MOODS, NAMES, SHAPES, SPORTS }

// 音がにていない言葉とまちがえると、よく聞く練習にならない
test.each(Object.entries(TABLES))('%s は、音がにている言葉があれば、必ずそれと聞きまちがえる', (_, words) => {
  for (const correct of words) {
    const similar = words.filter((word) => correct.near.includes(word.english)).map((word) => word.japanese)
    if (similar.length === 0) continue
    for (let seed = 0; seed < 50; seed++) {
      const { pon } = seeded(seed, () =>
        memoQuestion({
          english: correct.english,
          slots: [{ label: '', correct, words }],
          story: '',
          opening: '',
          oops: () => '',
        }),
      )
      expect(similar, correct.english).toContain(pon[0]?.voice)
    }
  }
})

// つづりをまちがえると、にている言葉が無いことになり、だれも気づかない
test('にている言葉は、数を少なくした表のほかは、全部その表の中にある', () => {
  for (const [name, words] of Object.entries(TABLES)) {
    const known = (name === 'FEW_COUNTS' ? COUNTS : words).map((word) => word.english)
    for (const word of words) {
      expect(known, `${name} の ${word.english}`).toEqual(expect.arrayContaining([...word.near]))
      expect(word.near).not.toContain(word.english)
    }
  }
})

test('聞き分けの大事な組が、にている言葉に入っている', () => {
  const near = (words: typeof FOODS, english: string) => words.find((word) => word.english === english)?.near
  for (let ones = 3; ones <= 9; ones++) {
    const teen = COUNTS[ones + 10 - 2]
    const one = COUNTS[ones - 2]
    expect(teen?.near, `${teen?.english} と ${one?.english}`).toContain(one?.english)
  }
  expect(near(FOODS, 'lemons')).toContain('melons')
  expect(near(NAMES, 'Emma')).toContain('Anna')
  expect(near(MOODS, 'happy')).toContain('hungry')
  expect(near(LETTERS, 'M')).toEqual(['N'])
})
