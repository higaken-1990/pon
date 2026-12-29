import { describe, expect, test } from 'vitest'
import { toQuestion } from './notation'

const entry = (text: string) => ({ story: 'ばめん。', text, hint: 'ひんと', oops: 'けつまつ' })

describe('書き方を読み解く', () => {
  test('文を区切る書き方と、声の書き分け', () => {
    const question = toQuestion(entry('{あ=い|う|え}が~わが/いるよ。'), 'x')
    expect(question).toMatchObject({ layout: 'sentence', wrongAt: 0, choices: ['あが', 'いが', 'うが', 'えが'] })
    expect(question.pon).toEqual([
      { text: 'あが', voice: 'わが' },
      { text: 'いるよ。', voice: 'いるよ。' },
    ])
    expect(question.good[0]).toEqual({ text: 'いが', voice: 'わが' })
    expect(question).not.toHaveProperty('reason')
    expect(question).not.toHaveProperty('figure')
  })

  test('1行ずつと横に並べる式、わけと文章', () => {
    expect(toQuestion(entry('＞{あ=い|う|え}/だから{か=き}'), 'x')).toMatchObject({
      layout: 'rows',
      pon: [{ text: 'あ' }, { text: 'だからか' }],
      good: [{ text: 'い' }, { text: 'だからき' }],
    })
    expect(toQuestion({ ...entry('＝{a=b|c|d}'), reason: 'わけ', passage: '文章' }, 'x')).toMatchObject({
      layout: 'equation',
      reason: 'わけ',
      figure: { type: 'passage', text: '文章' },
    })
  })

  test.each([
    ['{ } が無い', 'あ/い', 'まちがいの { } が無い'],
    ['| が無い', '{あ=い}/う', 'まちがいの { } が無い'],
    ['まちがいが2つ', '{あ=い|う|え}/{か=き|く|け}', '2つ以上'],
    ['同じ区切りに2つ', '{あ=い|う|え}{か=き|く|け}', '2つ以上'],
    ['前の区切りに { }', '{か=き}/{あ=い|う|え}', 'まちがいより前'],
    ['声の側にだけ選択肢', 'あ~{あ=い|う|え}', '字の側'],
    ['= が無い', '{あ|い|う|え}', '形でない'],
    ['= が2つ', '{あ=い=う|え}', '形でない'],
    ['選択肢が3つ', '{あ=い|う}', '4つでない'],
    ['選択肢が5つ', '{あ=い|う|え|お}', '4つでない'],
    ['ポンと正しい答えが同じ', '{あ=あ|う|え}', 'ポンの答えと正しい答えが同じ'],
    ['ほかの選択肢が同じ', '{あ=い|う|う}', '同じ選択肢'],
    ['閉じ忘れ', '{あ=い|う|え}/{か=き', '壊れている'],
    ['余った }', '{あ=い|う|え}/か}', '壊れている'],
    ['先頭でない ＞', '{あ=い|う|え}/＞か', '壊れている'],
  ])('%s はどの問題かを言って止まる', (_, text, why) => {
    const read = () => toQuestion(entry(text), 'nobasu')
    expect(read).toThrow(why)
    expect(read).toThrow(`nobasu: `)
    expect(read).toThrow(text)
  })
})
