import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Game } from './game/game'
import { sheetDays, type HomeworkLog } from './game/homework'
import { COURSES } from './lessons'
import type { CourseId } from './lessons/types'
import { Grain } from './parts/Grain'
import { isSending } from './record/box'
import { Book } from './scenes/book/Book'
import { Cover } from './scenes/cover/Cover'
import { Join, useInvite } from './scenes/family/Join'
import { Goodbye } from './scenes/goodbye/Goodbye'
import { Homework } from './scenes/homework/Homework'
import { sheetToShow } from './scenes/homework/morningSheet'
import { Parents } from './scenes/parents/Parents'
import { Play } from './scenes/play/Play'
import { wakeAudio, watchVisibility } from './sound/audio'
import { waitForVoices } from './sound/voice'

/** 触った時から音が出せる。画面が隠れたら止め、戻ったら次に触った時に起こす */
function useAudio() {
  useEffect(() => {
    const wake = (event: Event) => {
      // 音のボタンは、自分で切り替える
      if (event.target instanceof Element && event.target.closest('[aria-pressed]')) return
      void wakeAudio()
    }
    const stopWatching = watchVisibility()
    document.addEventListener('click', wake)
    document.addEventListener('touchend', wake, { passive: true })
    return () => {
      stopWatching()
      document.removeEventListener('click', wake)
      document.removeEventListener('touchend', wake)
    }
  }, [])
}

/** 開いた時と、閉じずに次の日になって戻った時に、前の日の紙があれば出す。遊んでいる途中には出さない */
function useMorningSheet(game: Game) {
  const [day, setDay] = useState(() => sheetToShow(game.getState().save))
  /** 閉じた日。まだ届いていなくても、開き直すまでは出さない。送りかけの紙を、もう1つ作らないように */
  const closed = useRef('')
  useEffect(() => {
    const back = () => {
      const { page, save } = game.getState()
      if (document.visibilityState !== 'visible' || page) return
      const found = sheetToShow(save)
      if (found && found.date !== closed.current) setDay((now) => now ?? found)
    }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [game])
  const close = () => {
    closed.current = day?.date ?? ''
    setDay(null)
  }
  return [day, close] as const
}

export function App({ game }: { game: Game }) {
  useAudio()
  const { save, course, page } = useSyncExternalStore(game.subscribe, game.getState)
  const [book, setBook] = useState<CourseId | null>(null)
  const [homework, setHomework] = useState<HomeworkLog | null>(null)
  const [morning, closeMorning] = useMorningSheet(game)
  const [invite, closeInvite] = useInvite()
  const [parents, setParents] = useState(false)

  const open = async (id: CourseId) => {
    // 待たないと、最初のせりふだけ声が出ない
    await wakeAudio()
    await waitForVoices(1000)
    game.open(id)
  }
  const [newest] = sheetDays(save)
  const onHomework = newest ? () => setHomework(newest) : null
  const progress = course && save.courses[course]
  return (
    <div className="notebook">
      <Grain />
      {invite ? (
        <Join key={invite} code={invite} onClose={closeInvite} />
      ) : parents ? (
        <Parents save={save} onStartOver={(id) => game.startOver(id)} onBack={() => setParents(false)} />
      ) : morning ? (
        <Homework save={save} first={morning} auto onBack={closeMorning} />
      ) : homework ? (
        <Homework save={save} first={homework} onBack={() => setHomework(null)} />
      ) : !page || !course || !progress ? (
        <Cover
          save={save}
          onSubject={(subject) => game.chooseSubject(subject)}
          onOpen={(id) => void open(id)}
          onBook={setBook}
          onHomework={onHomework}
          onParents={() => setParents(true)}
        />
      ) : page.phase === 'goodbye' ? (
        <Goodbye
          page={page}
          game={game}
          save={save}
          progress={progress}
          onBook={() => setBook(course)}
          onHomework={onHomework}
        />
      ) : (
        <Play
          page={page}
          game={game}
          course={COURSES[course]}
          progress={progress}
          onBook={() => setBook(course)}
          canSend={isSending()}
        />
      )}
      {book && <Book progress={save.courses[book]} onClose={() => setBook(null)} />}
    </div>
  )
}
