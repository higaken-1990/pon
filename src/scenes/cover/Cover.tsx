import { useEffect, useState } from 'react'
import { gaugeOf, lookOf, NEW_FORM_IDS, type CourseProgress } from '../../game/growth'
import { gaugeText } from '../../game/lines'
import type { SaveData, Subject } from '../../game/save'
import { COURSES } from '../../lessons'
import type { Course, CourseId } from '../../lessons/types'
import { InkFrame } from '../../parts/Ink'
import { InkButton } from '../../parts/InkButton'
import { Pon } from '../../parts/Pon'
import { petalsInk, spiralInk } from '../../parts/strokes'
import { effects, wakeAudio } from '../../sound/audio'
import { hasEnglishVoice, speak, waitForVoices } from '../../sound/voice'
import { Stroll } from './Stroll'

type Props = {
  save: SaveData
  onSubject: (subject: Subject) => void
  onOpen: (course: CourseId) => void
  onBook: (course: CourseId) => void
  onHomework: (() => void) | null
  onParents: () => void
}

export const SUBJECTS: readonly { id: Subject; name: string }[] = [
  { id: 'sansu', name: 'さんすう' },
  { id: 'kokugo', name: 'こくご' },
  { id: 'eigo', name: 'えいご' },
]

/** ページの かどから はみ出す、大きな はなまる。毎回同じ形なので、1度だけ作る */
const BLOOM = { spiral: spiralInk(200, 200, 96), petals: petalsInk(200, 200, 108) }

type InstallEvent = Event & { prompt: () => Promise<unknown> }
const isInstallEvent = (event: Event): event is InstallEvent => 'prompt' in event

/** アプリとして入れられる端末の時だけ、入れる関数を返す */
function useInstall() {
  const [offer, setOffer] = useState<InstallEvent | null>(null)
  useEffect(() => {
    const offered = (event: Event) => {
      event.preventDefault()
      if (isInstallEvent(event)) setOffer(event)
    }
    const installed = () => setOffer(null)
    addEventListener('beforeinstallprompt', offered)
    addEventListener('appinstalled', installed)
    return () => {
      removeEventListener('beforeinstallprompt', offered)
      removeEventListener('appinstalled', installed)
    }
  }, [])
  return (
    offer &&
    (() => {
      void offer.prompt()
      setOffer(null)
    })
  )
}

function CourseCard({
  course: { id, name, description },
  progress,
  onOpen,
  onBook,
}: { course: Course; progress: CourseProgress } & Pick<Props, 'onOpen' | 'onBook'>) {
  return (
    <li className="course">
      <button type="button" className="open" onClick={() => onOpen(id)}>
        <InkFrame tone="pencil" />
        <Pon form={lookOf(progress)} pose="stand" holding={null} />
        <span className="about">
          <b>{name}</b>
          <span>{description}</span>
          <span>{gaugeText(gaugeOf(progress))}</span>
        </span>
      </button>
      <div className="links">
        <InkButton tone="link" label={`${name}の ポンずかん`} onPress={() => onBook(id)}>
          ずかん {NEW_FORM_IDS.filter((id) => progress.met.includes(id)).length}/{NEW_FORM_IDS.length}
        </InkButton>
      </div>
    </li>
  )
}

/** 英語の声が出る端末か、始める前に確かめる */
function VoiceCheck() {
  const [found, setFound] = useState<boolean | null>(null)
  const check = async () => {
    await wakeAudio()
    if (!hasEnglishVoice()) await waitForVoices(1000)
    setFound(hasEnglishVoice())
    void speak("‹Hello! Let's play!›")
  }
  return (
    <div className="links">
      {found !== null && (
        <p role="status">
          {found
            ? 'きこえたかな？ きこえない ときは、音の 大きさを 見てね'
            : 'えいごの 声が ないみたい。おうちの人に、「文字読み上げ」の せっていで えいごを 入れて もらってね'}
        </p>
      )}
      <InkButton tone="link" onPress={() => void check()}>
        🔊 えいごの 声を ためす
      </InkButton>
    </div>
  )
}

export function Cover({ save, onSubject, onOpen, onBook, onHomework, onParents }: Props) {
  const install = useInstall()
  const courses = Object.values(COURSES).filter(({ subject }) => subject === save.subject)
  // 歩くのは、この教科で いちばん 教えた コースの ポン
  const raised = courses.reduce((a, b) => (save.courses[b.id].helped > save.courses[a.id].helped ? b : a))
  return (
    <main className="cover">
      <svg className="bloom" viewBox="0 0 400 400" aria-hidden="true">
        <path className="draw" d={BLOOM.spiral} pathLength="100" />
        <path className="draw later" d={BLOOM.petals} pathLength="100" />
      </svg>
      <h1>
        ポンの <br />
        やらかし
        <small>
          なまえ <b>ポン（ワン）</b>
        </small>
      </h1>
      <nav className="subjects" aria-label="きょうか">
        {SUBJECTS.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === save.subject}
            onClick={() => {
              effects.swipe()
              onSubject(id)
            }}
          >
            {name}
          </button>
        ))}
      </nav>
      <ul className="courses">
        {courses.map((course) => (
          <CourseCard
            key={course.id}
            course={course}
            progress={save.courses[course.id]}
            onOpen={onOpen}
            onBook={onBook}
          />
        ))}
      </ul>
      <footer>
        {save.subject === 'eigo' && <VoiceCheck />}
        <div className="bottom">
          <InkButton tone="small" onPress={onParents}>
            おうちの方へ
          </InkButton>
          <div className="links">
            {onHomework && (
              <InkButton tone="link" onPress={onHomework}>
                しゅくだいの かみを つくる
              </InkButton>
            )}
            {install && (
              <InkButton tone="link" onPress={install}>
                アプリとして いれる
              </InkButton>
            )}
          </div>
        </div>
      </footer>
      {/* 見出しの 右に 置く。脇役なので、順番は さいご */}
      <Stroll key={raised.id} look={lookOf(save.courses[raised.id])} />
    </main>
  )
}
