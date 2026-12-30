import { useEffect, useState } from 'react'
import { inviteIn, join, type Joined } from '../../family'
import { InkButton } from '../../parts/InkButton'
import { Slip } from '../../parts/Slip'

/** 招待リンクで開いた時の合言葉。読んだら URL から消し、履歴や画面の写しに残さない */
export function useInvite() {
  const [code, setCode] = useState(() => inviteIn(location.hash))
  useEffect(() => {
    const read = () => {
      const found = inviteIn(location.hash)
      if (!found) return
      setCode(found)
      history.replaceState(null, '', location.pathname)
    }
    read()
    addEventListener('hashchange', read)
    return () => removeEventListener('hashchange', read)
  }, [])
  return [code, () => setCode(null)] as const
}

const SAYS: Readonly<Record<Joined, string>> = {
  joined: 'つながりました。これからは、宿題の紙と、よく朝の ほめ言葉が、招待した人の Discord に届きます。',
  used: 'このリンクは、もう使えません。1度使ったか、作ってから7日を過ぎています。新しいリンクをもらってください。',
  later: 'つなげませんでした。電波のある所で、もう一度おしてください。',
}

/** 招待リンクを開いた時に出る所。リンクを先に読む仕組みに使われないよう、押してからつなぐ */
export function Join({ code, onClose }: { code: string; onClose: () => void }) {
  const [state, setState] = useState<Joined | 'asking' | 'busy'>('asking')
  const connect = async () => {
    setState('busy')
    setState(await join(code))
  }
  const waiting = state !== 'joined' && state !== 'used'
  return (
    <main className="parents">
      <h1>ポンの 招待</h1>
      <Slip>
        <p>
          この端末をつなぐと、ポンに教えた日の宿題の紙（日付、問題、教えた数）と、つぎの朝のほめ言葉（教えた数、教えたこと）が、招待した人の
          Discord に、その人が付けた呼び名といっしょに届きます。 名前の らんは、空のまま送ります。
        </p>
      </Slip>
      <p role="status">{state === 'asking' || state === 'busy' ? '' : SAYS[state]}</p>
      <div className="answers">
        {waiting && (
          <InkButton tone="main" disabled={state === 'busy'} onPress={() => void connect()}>
            この端末を つなぐ
          </InkButton>
        )}
        <InkButton tone={waiting ? 'choice' : 'main'} disabled={state === 'busy'} onPress={onClose}>
          {waiting ? 'つながない' : 'ポンであそぶ'}
        </InkButton>
      </div>
    </main>
  )
}
