import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Game } from './game/game'
import { helpedToday, sheetChoices } from './game/homework'
import { COURSES } from './lessons'
import type { CourseId } from './lessons/types'
import { Grain } from './parts/Grain'
import { isSending } from './record/box'
import { Book } from './scenes/book/Book'
import { Cover } from './scenes/cover/Cover'
import { Goodbye } from './scenes/goodbye/Goodbye'
import { Homework } from './scenes/homework/Homework'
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

export function App({ game }: { game: Game }) {
  useAudio()
  const { save, course, page } = useSyncExternalStore(game.subscribe, game.getState)
  const [book, setBook] = useState<CourseId | null>(null)
  const [homework, setHomework] = useState(false)
  // 表紙からは行けない。おうちの人だけが、#ouchi を付けた URL で開く
  const [parents, setParents] = useState(() => location.hash === '#ouchi')

  const open = async (id: CourseId) => {
    // 待たないと、最初のせりふだけ声が出ない
    await wakeAudio()
    await waitForVoices(1000)
    game.open(id)
  }
  const canMakeSheet = helpedToday(save.log) > 0 && sheetChoices(save.log).length > 0
  const onHomework = canMakeSheet ? () => setHomework(true) : null
  const progress = course && save.courses[course]
  return (
    <div className="notebook">
      <Grain />
      {parents ? (
        <Parents onBack={() => setParents(false)} />
      ) : homework ? (
        <Homework save={save} onBack={() => setHomework(false)} />
      ) : !page || !course || !progress ? (
        <Cover
          save={save}
          onSubject={(subject) => game.chooseSubject(subject)}
          onOpen={(id) => void open(id)}
          onStartOver={(id) => game.startOver(id)}
          onBook={setBook}
          onHomework={onHomework}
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
