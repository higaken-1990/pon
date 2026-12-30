// 招待していない端末に、アプリの代わりに出すページ（worker/page.ts）。招待リンクを受けたら、開き直してアプリを出す
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './design/theme.css'
import { Grain } from './parts/Grain'
import { Join, useInvite } from './scenes/family/Join'

function Key() {
  const [code, close] = useInvite()
  return (
    <div className="notebook">
      <Grain />
      {code ? (
        // つながっていれば、開き直すとアプリになる。つながなかった時は、このページのまま
        <Join key={code} code={code} onClose={() => (close(), location.reload())} />
      ) : (
        <main className="parents">
          <h1>招待リンクが いります</h1>
          <p>ポンで あそべるのは、招待した端末だけです。招待した人から もらったリンクを、この端末で開いてください。</p>
        </main>
      )}
    </div>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('#root が無い')
createRoot(root).render(
  <StrictMode>
    <Key />
  </StrictMode>,
)
