// 前の URL に置く、ひっこしの お知らせ。記録を新しい URL に渡す。前の記録は消さない
import { createRoot } from 'react-dom/client'
import '../src/design/theme.css'
import { packSave } from '../src/game/moving'
import { Bubble } from '../src/parts/Bubble'
import { Grain } from '../src/parts/Grain'
import { InkButton } from '../src/parts/InkButton'
import { Pon } from '../src/parts/Pon'

const go = () => {
  let saved: string | null = null
  try {
    saved = localStorage.getItem('pon')
  } catch {
    // 記録が読めなくても、新しい所へは行ける
  }
  location.href = import.meta.env.VITE_PON_URL + (saved === null ? '' : packSave(saved))
}

const root = document.getElementById('root')
if (!root) throw new Error('#root が無い')
createRoot(root).render(
  <div className="notebook">
    <Grain />
    <main className="moving">
      <h1>ひっこし したよ！</h1>
      <div className="hello">
        <Pon form="chibi" pose="dance" holding={null} />
        <Bubble>あたらしい おうちで まってるワン！ いままでの きろくも もっていくワン！</Bubble>
      </div>
      <InkButton tone="main" onPress={go}>
        あたらしい ポンへ
      </InkButton>
      <p>おうちの方へ：ホーム画面に入れている時は、うつった先で、もう一度入れてください。</p>
    </main>
  </div>,
)
