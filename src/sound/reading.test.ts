import { describe, expect, test } from 'vitest'
import { oldLogic } from '../../test/old'
import { readNumber, toSpeech } from './reading'

const READINGS = {
  '10': 'ジュウ',
  '10こ': 'ジュッコ',
  '8こ': 'ハッコ',
  '6こ': 'ロッコ',
  '13こ': 'ジュウサンコ',
  '4じ30ぷん': 'ヨジサンジュップン',
  '7時5分': 'シチジゴフン',
  '9時45分': 'クジヨンジュウゴフン',
  '1時間': 'イチジカン',
  '12時10分': 'ジュウニジジュップン',
  '1つ': 'ヒトツ',
  '9つ': 'ココノツ',
  '1人': 'ヒトリ',
  '4人': 'ヨニン',
  '8本': 'ハッポン',
  '3本': 'サンボン',
  '1めもり': 'ヒトメモリ',
  '1はこ': 'ヒトハコ',
  '300': 'サンビャク',
  '604': 'ロッピャクヨン',
  '815円': 'ハッピャクジュウゴエン',
  '1000': 'セン',
  '8000g': 'ハッセングラム',
  '23000': 'ニマンサンゼン',
  '40000': 'ヨンマン',
  '1.2L': 'イッテンニリットル',
  '0.12L': 'レイテンイチニリットル',
  '0.1が 12こ': 'レイテンイチが ジュウニコ',
  '10cm': 'ジュッセンチ',
  '6km': 'ロッキロメートル',
  '□＝45－18': 'しかくは ヨンジュウゴひくジュウハチ',
  'なんm？ …え！？ あ': 'なんメートル？え？あ',
  '20かいめ': 'ニジュッカイめ',
  '1回': 'イッカイ',
  '6回': 'ロッカイ',
  '4回': 'ヨンカイ',
}

describe('声に出す読み', () => {
  test.each(Object.entries(READINGS))('%s は %s と読む', (text, speech) => {
    expect(toSpeech(text)).toBe(speech)
  })

  test('0 から 99999 まで、カタカナだけで、同じ読みが無い', () => {
    const readings = Array.from({ length: 100000 }, (_, n) => readNumber(n))
    expect(readings.filter((r) => !/^[ァ-ヶー]+$/.test(r))).toEqual([])
    expect(new Set(readings).size).toBe(100000)
  })

  test('前の版と同じ読みになる', () => {
    const counters = [
      '',
      'km',
      'cm',
      'kg',
      'キロ',
      'm',
      'g',
      'L',
      'こ',
      'かい',
      '回',
      'つ',
      '時間',
      '時',
      'じ',
      '分',
      'ふん',
      'ぷん',
      '本',
      '人',
      '円',
      'はこ',
      'めもり',
    ]
    for (const counter of counters)
      for (let n = 0; n < 1300; n++) {
        const text = `${n}${counter}＋${n / 10}L…？`
        if (toSpeech(text) !== oldLogic.yomi(text)) expect(toSpeech(text)).toBe(oldLogic.yomi(text))
      }
  })
})
