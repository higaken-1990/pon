import { useState } from 'react'
import { morningState, turnOff, turnOn } from '../../morning'
import { InkButton } from '../../parts/InkButton'
import { Slip } from '../../parts/Slip'

type Props = {
  /** 最後に遊んだ日 */
  playedOn: string | undefined
  onBack: () => void
}

const NOW = {
  on: 'いまは、お知らせします。',
  off: 'いまは、お知らせしません。',
  blocked:
    'この端末で、ポンの通知が止められています。ホーム画面のポンを長くおして、アプリ情報の「通知」から許してください。',
  unable: 'このブラウザでは、お知らせを出せません。Android の Chrome で開いてください。',
} as const

const NO_SIGNAL = 'できませんでした。電波のある所で、もう一度おしてください。'
const NOT_ALLOWED = '通知の許しが出ていません。もう一度おして、「許可」をえらんでください。'

/** 朝7時のお知らせを、始めたりやめたりする所。端末の許しが要るので、おうちの人が決める */
export function Morning({ playedOn, onBack }: Props) {
  const [state, setState] = useState(morningState)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const change = async (act: () => Promise<boolean>) => {
    setBusy(true)
    const done = await act().catch(() => false)
    const now = morningState()
    setState(now)
    setFailed(!done && (now === 'on' || now === 'off'))
    setBusy(false)
  }
  return (
    <main className="parents">
      <h1>朝の お知らせ</h1>
      <Slip>
        <p>
          ポンに教えた次の日の朝7時ごろ、何問教えたかを、お子さんがじまんできる言葉で通知します。遊ばなかった日の次の朝は、何も出しません。端末が通知を許していれば、初めから出します。
          <b>{NOW[state]}</b>
        </p>
        <h2>預かる物</h2>
        <p>
          通知の宛先と、遊んだ日だけ。送る時に消します。Google
          の仕組みを通りますが、通るのは合図だけです。前の画面で記録を送らないようにしていても、この2つは預かります。
        </p>
      </Slip>
      <p role="status">{failed && (Notification.permission === 'granted' ? NO_SIGNAL : NOT_ALLOWED)}</p>
      <div className="answers">
        {state === 'on' && (
          <InkButton tone="choice" disabled={busy} onPress={() => void change(turnOff)}>
            お知らせを やめる
          </InkButton>
        )}
        {state === 'off' && (
          <InkButton tone="choice" disabled={busy} onPress={() => void change(() => turnOn(playedOn))}>
            お知らせを 出す
          </InkButton>
        )}
        <InkButton tone="main" onPress={onBack}>
          もどる
        </InkButton>
      </div>
    </main>
  )
}
