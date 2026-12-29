// 押す所の枠。いま何をする時かを1行で言い、その時に押せる物だけを出す
import type { ReactNode } from 'react'
import type { Game, Page } from '../../game/game'
import { canFightBoss, canHatchEgg, SNACKS, type CourseProgress } from '../../game/growth'
import { hurrying, SNACK_NAMES } from '../../game/lines'
import { plain } from '../../lessons/rich'
import type { Course } from '../../lessons/types'
import { InkButton } from '../../parts/InkButton'
import { RedPen } from '../../parts/RedPen'
import { RichText } from '../../parts/RichText'
import { Snack } from '../../parts/Snack'
import { useFit } from '../../parts/useFit'

type Props = {
  page: Page
  game: Game
  course: Course
  progress: CourseProgress
  auto: boolean
  onAuto: () => void
  onBook: () => void
}

const Todo = ({ children }: { children: ReactNode }) => <p className="todo">{children}</p>

/** 赤ペンを持って、次にかく所を待っている */
const Waiting = ({ children }: { children: ReactNode }) => (
  <div className="idle">
    <RedPen />
    <Todo>{children}</Todo>
  </div>
)

function Choices({ page, game }: Pick<Props, 'page' | 'game'>) {
  const { choices, triedChoices, question } = page
  const digits = question.form === 'column'
  return (
    <>
      <Todo>{digits ? '赤まるの 数字、ほんとうは なに？' : 'ここ、ほんとうは どれ？'}</Todo>
      <div className={digits ? 'digits' : 'choices'} data-long={choices.some((choice) => plain(choice).length > 11)}>
        {choices.map((choice, number) => (
          <InkButton
            key={number}
            tone="choice"
            disabled={triedChoices.includes(number)}
            onPress={() => game.choose(number)}
          >
            <RichText text={choice} />
          </InkButton>
        ))}
      </div>
    </>
  )
}

const Reasons = ({ page: { reasons, triedReasons, fight }, game }: Pick<Props, 'page' | 'game'>) => (
  <>
    <Todo>どうして そうなるか、{fight ? 'おやだま' : 'ポン'}に おしえて！</Todo>
    <div className="reasons">
      {reasons.map(({ say }, number) => (
        <InkButton
          key={say}
          tone="choice"
          disabled={triedReasons.includes(number)}
          onPress={() => void game.teach(number)}
        >
          <RichText text={say} />
        </InkButton>
      ))}
    </div>
  </>
)

const Snacks = ({ game }: Pick<Props, 'game'>) => (
  <>
    <Todo>なにを たべさせる？ それで そだちかたが かわるよ</Todo>
    <div className="snacks">
      {SNACKS.map((snack) => (
        <InkButton key={snack} tone="choice" onPress={() => void game.giveSnack(snack)}>
          <Snack name={snack} />
          {SNACK_NAMES[snack]}
        </InkButton>
      ))}
    </div>
  </>
)

const Egg = ({ game }: Pick<Props, 'game'>) => (
  <div className="next">
    <Todo>たまごを、ゆびで 3かい つついてね</Todo>
    <InkButton tone="main" onPress={() => game.poke()}>
      トントン
    </InkButton>
  </div>
)

const Next = ({ page, game, progress, onBook }: Pick<Props, 'page' | 'game' | 'progress' | 'onBook'>) => {
  const boss = !page.fight && canFightBoss(progress)
  return (
    <div className="next">
      <p className="count">
        {page.byChild ? (
          <>
            はなまる <b>{progress.helped}</b>こめ
          </>
        ) : page.grown ? (
          'これから よろしくね！'
        ) : (
          'ポンが じぶんで できた！'
        )}
      </p>
      <InkButton tone="main" onPress={() => (boss ? game.fight() : void game.next())}>
        {boss ? 'おやだまに いどむ！' : page.fight ? 'つぎの まちがいへ' : 'つぎの ページ'}
      </InkButton>
      <div className="links">
        {boss && (
          <InkButton tone="link" onPress={() => void game.next()}>
            つぎの ページ
          </InkButton>
        )}
        {!page.fight && canHatchEgg(progress) && (
          <InkButton tone="link" onPress={() => game.newEgg()}>
            🥚 あたらしい たまごへ
          </InkButton>
        )}
        <InkButton tone="link" onPress={onBook}>
          ポンずかん
        </InkButton>
      </div>
    </div>
  )
}

function Contents(props: Props) {
  const { page, game, course, auto, onAuto } = props
  const paper = page.question.form === 'thinking' && page.question.layout !== 'rows'
  const place = paper ? 'ところ' : page.question.form === 'column' ? '数字' : 'かんがえ'
  const allRight = (
    <InkButton tone="choice" onPress={() => game.approve()}>
      ぜんぶ あってる！
    </InkButton>
  )
  const writer = page.fight ? 'おやだま' : 'ポン'
  switch (page.phase) {
    case 'egg':
      return <Egg game={game} />
    case 'opening':
      return <Waiting>{page.reading ? 'もんだいを、いっしょに よんでね' : `${writer}が かんがえを かくよ`}</Waiting>
    case 'writing':
      return <Waiting>へんな {place}を 見つけたら、赤ペンで かこんでね</Waiting>
    case 'asking':
      return (
        <>
          <Todo>へんな {place}は ある？ 赤ペンで かこんでね</Todo>
          <p className="hurrying" data-tension={page.tension}>
            {hurrying(course.subject, page.tension, writer)}
          </p>
          <div className="answers">
            <InkButton tone="choice" onPress={() => game.hold()}>
              まって！
            </InkButton>
            {allRight}
          </div>
        </>
      )
    case 'waiting':
      return (
        <>
          <Waiting>へんな {place}を、赤ペンで かこんでね</Waiting>
          <div className="answers">{allRight}</div>
        </>
      )
    case 'lost':
      return <Waiting>どこの せい？ へんな {place}を かこんでね</Waiting>
    case 'choosing':
      return <Choices page={page} game={game} />
    case 'teaching':
      return <Reasons page={page} game={game} />
    case 'rewriting':
      return <Waiting>{writer}が なおして いるよ…</Waiting>
    case 'praise':
      return (
        <>
          <Waiting>ゆびで ぐるぐるっと、はなまるを かいてね</Waiting>
          {!auto && (
            <InkButton tone="link" onPress={onAuto}>
              かわりに かいて もらう
            </InkButton>
          )}
        </>
      )
    case 'snack':
      return <Snacks game={game} />
    case 'growing':
      return <Todo>ポンの ようすが…</Todo>
    case 'ready':
      return <Next {...props} />
    case 'goodbye':
      return null
  }
}

export function Tool(props: Props) {
  const { page } = props
  const tool = useFit<HTMLDivElement>(`${page.id} ${page.phase}`)
  return (
    <div className="tool" ref={tool} data-phase={page.phase}>
      <Contents {...props} />
    </div>
  )
}
