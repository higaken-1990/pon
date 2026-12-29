// 考えの枠。貼ったプリント（問題）と、ポンの考えを載せる
import { sentences, type Game, type Page } from '../../game/game'
import { ColumnSum } from '../../parts/ColumnSum'
import { Figure } from '../../parts/Figure'
import { InkButton } from '../../parts/InkButton'
import { RichText } from '../../parts/RichText'
import { Slip } from '../../parts/Slip'
import { Thinking } from '../../parts/Thinking'
import { useFit } from '../../parts/useFit'
import type { Rich } from '../../lessons/types'
import { hasEnglishVoice } from '../../sound/voice'
import { useSound } from '../useSound'
import { canCircle, cellsOf, rowsOf, tiersOf } from './view'

const Sentences = ({ text, reading }: { text: Rich; reading: number | null }) => (
  <>
    {sentences(text).map((sentence, index) => (
      <span key={index} data-reading={reading === index}>
        <RichText text={sentence} />
      </span>
    ))}
  </>
)

/** 英語は先に聞く。つづりは、声が出せない時と、答えが分かった後だけ見せる */
function Heard({ page, game, english }: { page: Page; game: Game; english: string }) {
  const sound = useSound()
  const spelled = page.corrected || page.phase === 'ready' || sound === 'off' || !hasEnglishVoice()
  return (
    <div className="heard" data-reading={page.reading?.part === 'english'}>
      <InkButton tone="small" onPress={() => void game.listenAgain()}>
        🔊 もう いちど きく
      </InkButton>
      <p lang="en">{spelled && english.replaceAll('|', ' ')}</p>
    </div>
  )
}

export function Board({ page, game, children }: { page: Page; game: Game; children?: React.ReactNode }) {
  const { question, story, reading, thing } = page
  const board = useFit<HTMLDivElement>(`${page.id} ${page.corrected} ${page.mended} ${page.phase}`)
  const at = (part: 'story' | 'passage' | 'line') => (reading?.part === part ? reading.index : null)
  const onCircle = canCircle(page)
    ? (index: number) => {
        game.circle(index)
        return game.getState().page?.found === index
      }
    : undefined
  const thinking = question.form === 'thinking'
  const figure = thinking ? question.figure : undefined
  return (
    <div className="board" ref={board}>
      <Slip label="もんだい">
        <p className="story">
          <Sentences text={story} reading={at('story')} />
        </p>
        {figure?.type === 'passage' ? (
          <p className="passage">
            <Sentences text={figure.text} reading={at('passage')} />
          </p>
        ) : (
          figure && (
            <div className="figure" data-type={figure.type}>
              <Figure figure={figure} thing={thing} />
            </div>
          )
        )}
        {thinking && question.listening && <Heard page={page} game={game} english={question.listening.english} />}
      </Slip>
      <div className="thoughts">
        {thinking ? (
          <Thinking
            layout={question.layout}
            rows={rowsOf(page, question)}
            tiers={tiersOf(question)}
            chained={question.chained ?? false}
            reading={at('line')}
            onCircle={onCircle}
          />
        ) : (
          <ColumnSum question={question} cells={cellsOf(page, question)} reading={at('line')} onCircle={onCircle} />
        )}
        {children}
      </div>
    </div>
  )
}
