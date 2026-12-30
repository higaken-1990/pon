import { useState } from 'react'
import { isMember } from '../../family'
import type { SaveData } from '../../game/save'
import type { CourseId } from '../../lessons/types'
import { InkButton } from '../../parts/InkButton'
import { Slip } from '../../parts/Slip'
import { isSending, send, startSending, stopSending } from '../../record/box'
import { Morning } from './Morning'
import { StartOver } from './StartOver'

type Props = { save: SaveData; onStartOver: (course: CourseId) => void; onBack: () => void }

/** おうちの人が、遊んだ記録を送るかどうかを決め、コースを最初に戻す所。何も選ばなければ送る */
export function Parents({ save, onStartOver, onBack }: Props) {
  const [starting, setStarting] = useState(false)
  const [morning, setMorning] = useState(false)
  const [sending, setSending] = useState(isSending)
  const [failed, setFailed] = useState(false)
  const stop = async () => {
    const stopped = await stopSending()
    setFailed(!stopped)
    setSending(!stopped)
  }
  if (starting) return <StartOver save={save} onStartOver={onStartOver} onBack={() => setStarting(false)} />
  if (morning) return <Morning playedOn={save.log?.date} onBack={() => setMorning(false)} />
  return (
    <main className="parents">
      <h1>おうちの方へ</h1>
      <Slip>
        <p>
          あそんだ記録は、ポンを作る人に届きます。わかりにくい所を見つけて直すためです。送りたくない時は、下のボタンでやめられます。
          <b>いまは、{sending ? '送っています' : '送っていません'}。</b>
        </p>
        <h2>送る物</h2>
        <p>
          出た問題、おしたボタン、えらんだ答えと、その時刻。画面の大きさ、エラーの種類、端末を見分けるための
          でたらめな番号
        </p>
        <h2>送らない物</h2>
        <p>
          名前、声、書いた字、場所
          {isMember() &&
            '。宿題の紙、ほめ言葉、記録のまとめは、呼び名つきで、招待した人の Discord に届きます（AI の Muse と Gemma も読みます）'}
        </p>
        <p>記録は180日で消えます。送るのをやめると、送った分もすぐに消します。</p>
      </Slip>
      <p role="status">{failed && '消せませんでした。電波のある所で、もう一度おしてください。'}</p>
      <div className="answers">
        {sending ? (
          <InkButton tone="choice" onPress={() => void stop()}>
            やめて、記録を消す
          </InkButton>
        ) : (
          <InkButton
            tone="choice"
            onPress={() => {
              startSending()
              setSending(isSending())
              void send()
            }}
          >
            記録を送る
          </InkButton>
        )}
        <InkButton tone="choice" onPress={() => setMorning(true)}>
          朝の お知らせ
        </InkButton>
        <InkButton tone="main" onPress={onBack}>
          ポンであそぶ
        </InkButton>
        <InkButton tone="link" onPress={() => setStarting(true)}>
          コースを さいしょから
        </InkButton>
      </div>
    </main>
  )
}
