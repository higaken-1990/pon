// 3年生の英語（外国語活動）。流れる英語を聞いて、ポンのメモを直す
import type { Course } from '../types'
import { clapQuestion } from './clap'
import { likesQuestion } from './likes'
import {
  alphabetQuestion,
  favoriteQuestion,
  greetingQuestion,
  orderQuestion,
  stickerQuestion,
  touchQuestion,
} from './memo'
import { riddleQuestion } from './riddle'

export const eigo3: Course = {
  id: 'e3',
  subject: 'eigo',
  grade: 3,
  name: '3年生コース',
  description: '3年生で なれる えいご',
  skills: [
    {
      id: 'enKazu',
      teaching: {
        reason: 'えいごの 数は、にた 音に 気を つけて 聞くんだよ',
        jokes: [
          { say: '大きい 声の ほうが 多いんだよ', reply: '100こーー！！ …お店が からっぽに なった！' },
          { say: '指が たりないから 10までで いいよ', reply: '足の 指も つかう！ …くつした ぬぐね' },
        ],
        learned: 'えいごの 数',
      },
      make: orderQuestion,
    },
    {
      id: 'enSuki',
      teaching: {
        reason: '「‹I like› …」の あとに、すきな ものが 来るんだよ',
        jokes: [
          { say: 'かみの 色で 決まるんだよ', reply: 'ぼうし かぶってる！ …見えない！' },
          { say: 'ポンの すきな ものを 書けば いいよ', reply: 'おひるね！ …スポーツじゃ なかった！' },
        ],
        learned: '色と スポーツ',
      },
      make: favoriteQuestion,
    },
    {
      id: 'enKirai',
      teaching: {
        reason: "‹don't like› は、すきじゃ ないって ことだよ",
        jokes: [
          { say: 'わらって いたら すきなんだよ', reply: 'にがい 顔で わらってる！ …どっち！？' },
          { say: 'きらいな ものは ポンが 食べて あげるよ', reply: 'もぐもぐ… ポンも にがてだった！' },
        ],
        learned: 'すき・すきじゃ ない',
      },
      make: likesQuestion,
    },
    {
      id: 'enKibun',
      teaching: {
        reason: "「‹I'm› …」の あとに、名前や ようすが 来るんだよ",
        jokes: [
          { say: 'おなかの 音を 聞けば わかるよ', reply: 'ぐぅ〜… あっ、ポンの おなかだった！' },
          { say: 'みんな いつも ねむいんだよ', reply: 'おやすみ… って、ポンが ねちゃった！' },
        ],
        learned: 'あいさつと 気持ち',
      },
      make: greetingQuestion,
    },
    {
      id: 'enAbc',
      teaching: {
        reason: 'にた 名前の 字は、よく 聞いて くらべるんだよ',
        jokes: [
          { say: '形が きれいな ほうで いいよ', reply: 'どれも きれい！ …えらべない！' },
          { say: 'さかさに すれば ぜんぶ 同じだよ', reply: 'さかだちした！ …目が まわった〜！' },
        ],
        learned: 'アルファベット',
      },
      make: alphabetQuestion,
    },
    {
      id: 'enKatachi',
      teaching: {
        reason: '数、色、形の じゅんに 言って いるんだよ',
        jokes: [
          { say: 'かどを 食べれば 丸に なるよ', reply: 'ガジガジ… かたい！ 紙だった！' },
          { say: '目を つぶって えらぶんだよ', reply: 'えいっ！ …それは ポンの しっぽ！' },
        ],
        learned: '色と 形',
      },
      make: stickerQuestion,
    },
    {
      id: 'enNazo',
      teaching: {
        reason: 'ヒントを 1つずつ 聞いて、合う ものを さがすんだよ',
        jokes: [
          { say: 'さいしょに うかんだ ものが 答えだよ', reply: 'どらやき！ …いつも それに なっちゃう！' },
          { say: '答えは かばんの 中に あるよ', reply: 'ごそごそ… おにぎりしか ない！' },
        ],
        learned: 'えいごの なぞなぞ',
      },
      make: riddleQuestion,
    },
    {
      id: 'enKarada',
      teaching: {
        reason: '「‹Touch your› …」の あとが、さわる ところだよ',
        jokes: [
          { say: 'すきな ところを さわれば いいよ', reply: 'しっぽ！ …ずるいって 言われた！' },
          { say: 'まわりの 人の まねを すれば いいよ', reply: 'となりの 人も ポンの まね してた！' },
        ],
        learned: '体の 言葉',
      },
      make: touchQuestion,
    },
    {
      id: 'enHaku',
      teaching: {
        reason: 'えいごと 日本語では、音の まとまりの 数が ちがうんだよ',
        jokes: [
          { say: 'つかれるまで たたくんだよ', reply: 'パチパチパチパチ… 手が まっ赤！' },
          { say: '大きい 音なら 1回で いいよ', reply: 'バチーン！！ …ポンが びっくりした！' },
        ],
        learned: 'えいごの リズム',
      },
      make: clapQuestion,
    },
  ],
}
