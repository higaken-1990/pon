// 子どもに見せる文の決まり。教科のテストから使う
import { expect } from 'vitest'
import { forFirstGrade } from '../src/lessons/kana'
import { plain } from '../src/lessons/rich'
import type { Rich } from '../src/lessons/types'
import { toSpeech } from '../src/sound/reading'

// 学年別漢字配当表（1年 80字、2年 160字、3年 200字）
export const KANJI = {
  1: '一右雨円王音下火花貝学気九休玉金空月犬見五口校左三山子四糸字耳七車手十出女小上森人水正生青夕石赤千川先早草足村大男竹中虫町天田土二日入年白八百文木本名目立力林六',
  2: '引羽雲園遠何科夏家歌画回会海絵外角楽活間丸岩顔汽記帰弓牛魚京強教近兄形計元言原戸古午後語工公広交光考行高黄合谷国黒今才細作算止市矢姉思紙寺自時室社弱首秋週春書少場色食心新親図数西声星晴切雪船線前組走多太体台地池知茶昼長鳥朝直通弟店点電刀冬当東答頭同道読内南肉馬売買麦半番父風分聞米歩母方北毎妹万明鳴毛門夜野友用曜来里理話',
  3: '丁世両主乗予事仕他代住使係倍全具写列助勉動勝化区医去反取受号向君味命和品員商問坂央始委守安定実客宮宿寒対局屋岸島州帳平幸度庫庭式役待急息悪悲想意感所打投拾持指放整旅族昔昭暑暗曲有服期板柱根植業様横橋次歯死氷決油波注泳洋流消深温港湖湯漢炭物球由申界畑病発登皮皿相県真着短研礼神祭福秒究章童笛第筆等箱級終緑練羊美習者育苦荷落葉薬血表詩調談豆負起路身転軽農返追送速進遊運部都配酒重鉄銀開院陽階集面題飲館駅鼻',
} as const

/** 声の印 ‹ › と切れ目 | を外した、画面に出る文 */
export const shown = (text: Rich) => plain(text).replace(/[‹›]/g, '').replaceAll('|', ' ')

/** その学年までに習う漢字だけか */
export function expectKnownKanji(text: Rich, grade: 1 | 3) {
  const known = grade === 1 ? KANJI[1] : KANJI[1] + KANJI[2] + KANJI[3]
  const target = grade === 1 ? forFirstGrade(plain(text)) : plain(text)
  const unknown = [...target].filter((c) => /[一-龥]/.test(c) && !known.includes(c))
  expect(unknown, `習っていない漢字がある: ${target}`).toEqual([])
}

/** 日本語の声が読めない字（数字・英字・記号）が残らないか。‹ › の中は英語の声が読むので除く */
export function expectSpeakable(text: string) {
  const speech = toSpeech(text.replace(/‹[^‹›]*›/g, ''))
  expect(speech, `声が読めない字がある: ${text}`).not.toMatch(/[0-9０-９A-Za-z＋－×÷＝<>□‹›]|。\s*？|？\s*。|undefined/)
}

// 11種類の画面サイズで枠に入ると確かめた長さ。超える文を足す時は、短くするか、画面で確かめて上げる
const MAX = { 選択肢: 30, わけ: 38, せりふ: 52, 問題: 62, 考え: 30, 文章: 85 } as const

/** 枠に入る長さか。英字は幅がせまいので 0.6字と数える */
export function expectFits(place: keyof typeof MAX, text: Rich) {
  const target = shown(text)
  const english = /[a-z]/i.test(target)
  const width = Math.ceil([...target].reduce((sum, c) => sum + (english && /[a-z ,.'?]/i.test(c) ? 0.6 : 1), 0))
  expect(width, `${place}が長すぎて枠に入らない: ${target}`).toBeLessThanOrEqual(MAX[place])
}
