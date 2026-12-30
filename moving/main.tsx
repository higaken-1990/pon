// 前の URL に置く、ひっこしの お知らせ。遊んだ記録は渡さない
import { createRoot } from 'react-dom/client'
import '../src/design/theme.css'
import { Bubble } from '../src/parts/Bubble'
import { Grain } from '../src/parts/Grain'
import { InkButton } from '../src/parts/InkButton'
import { Pon } from '../src/parts/Pon'

const root = document.getElementById('root')
if (!root) throw new Error('#root が無い')
createRoot(root).render(
  <div className="notebook">
    <Grain />
    <main className="moving">
      <h1>ひっこし したよ！</h1>
      <div className="hello">
        <Pon form="sakasa" pose="dance" holding={null} />
        <Bubble>あたらしい おうちで まってるワン！ さいしょから いっしょに あそぶワン！</Bubble>
      </div>
      <InkButton tone="main" onPress={() => location.assign(import.meta.env.VITE_PON_URL)}>
        あたらしい ポンへ
      </InkButton>
      <p>
        おうちの方へ：うつった先で あそぶには、招待リンクが
        いります。あそんだ記録は、うつりません。ホーム画面に入れている時は、うつった先で、もう一度入れてください。
      </p>
    </main>
  </div>,
)
