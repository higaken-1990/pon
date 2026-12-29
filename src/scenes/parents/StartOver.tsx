import { useState } from 'react'
import { hasPlayed } from '../../game/growth'
import type { SaveData } from '../../game/save'
import { COURSES } from '../../lessons'
import type { CourseId } from '../../lessons/types'
import { InkButton } from '../../parts/InkButton'
import { Slip } from '../../parts/Slip'
import { SUBJECTS } from '../cover/Cover'

type Props = { save: SaveData; onStartOver: (course: CourseId) => void; onBack: () => void }

const nameOf = (id: CourseId) => {
  const { subject, name } = COURSES[id]
  return `${SUBJECTS.find((each) => each.id === subject)?.name} ${name}`
}

/** 1つのコースを最初に戻す所。元に戻せないので、子どもが押す画面には置かない */
export function StartOver({ save, onStartOver, onBack }: Props) {
  const [asking, setAsking] = useState<CourseId | null>(null)
  const [done, setDone] = useState<CourseId | null>(null)
  const played = Object.values(COURSES).filter(({ id }) => hasPlayed(save.courses[id]))
  return (
    <main className="parents">
      <h1>さいしょから</h1>
      <Slip>
        {asking ? (
          <p role="alert">「{nameOf(asking)}」を消しますか？ 育てたポンも、ずかんも、元に もどせません。</p>
        ) : (
          <p>えらんだコースだけを、始める前に もどします。育てたポンと、ずかんが消えます。</p>
        )}
      </Slip>
      <p role="status">{done && !asking && `「${nameOf(done)}」を消しました。`}</p>
      {asking ? (
        <div className="apart">
          <InkButton tone="main" onPress={() => setAsking(null)}>
            やめる
          </InkButton>
          <InkButton
            tone="choice"
            onPress={() => {
              onStartOver(asking)
              setDone(asking)
              setAsking(null)
            }}
          >
            消す
          </InkButton>
        </div>
      ) : (
        <div className="column">
          {played.map(({ id }) => (
            <InkButton key={id} tone="choice" onPress={() => setAsking(id)}>
              {nameOf(id)}
            </InkButton>
          ))}
          <InkButton tone="main" onPress={onBack}>
            もどる
          </InkButton>
        </div>
      )}
    </main>
  )
}
