import { useEffect, useRef, useState } from 'react'
import { helpedInTotal, sheetChoices, type SheetChoice } from '../../game/homework'
import type { SaveData } from '../../game/save'
import { COURSES } from '../../lessons'
import { InkButton } from '../../parts/InkButton'
import { Pon } from '../../parts/Pon'
import { RichText } from '../../parts/RichText'
import { effects } from '../../sound/audio'
import { speak } from '../../sound/voice'
import { makeSheet, sendPdf } from './makePdf'

type Made = { picture: string; pdf: Blob }
type Step =
  | { name: 'choosing' }
  | { name: 'making' }
  | { name: 'failed'; choice: SheetChoice }
  | { name: 'made'; made: Made }

const SAYS = {
  choosing: 'どれを いちばん 先生に 見せたい？ ポンは ぜんぶ じまんしたい！',
  making: 'かみに かいて いるよ… まってね！',
  failed: 'あれれ、かみが やぶけちゃった。もう いちど やってみて！',
  made: 'できた！ つづきは、かみに かいてね。せんせい！',
}

const teachingOf = ({ k, c }: SheetChoice) => COURSES[c].skills.find(({ id }) => id === k)?.teaching

/** まちがえた所と、直した所 */
function Mended({ choice: { v } }: { choice: SheetChoice }) {
  const { question } = v
  if (question.form === 'column') {
    const number = (digits: typeof question.good) =>
      digits
        .map(({ digit }) => digit)
        .toReversed()
        .join('')
    return (
      <>
        <s>{number(question.pon)}</s> → {number(question.good)}
      </>
    )
  }
  const { good, pon, wrongAt } = question
  return (
    <>
      <s>
        <RichText text={pon[wrongAt]?.text ?? ''} />
      </s>
      {' → '}
      <RichText text={good[wrongAt]?.text ?? ''} />
    </>
  )
}

/** しゅくだいの紙。1問を選ぶと、A4の PDF になる */
export function Homework({ save, onBack }: { save: SaveData; onBack: () => void }) {
  const [step, setStep] = useState<Step>({ name: 'choosing' })
  const alive = useRef(true)
  const { log } = save
  const choices = sheetChoices(log)
  useEffect(() => {
    void speak(SAYS[step.name])
  }, [step.name])
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  const make = async (choice: SheetChoice) => {
    if (!log) return
    setStep({ name: 'making' })
    effects.pencil()
    try {
      const { form } = save.courses[choice.c]
      const { picture, pdf } = await makeSheet({ log, choice, total: helpedInTotal(save.courses), form })
      if (!alive.current) return
      effects.fanfare()
      setStep({ name: 'made', made: { picture: URL.createObjectURL(picture), pdf } })
    } catch {
      if (alive.current) setStep({ name: 'failed', choice })
    }
  }
  const [first] = choices
  return (
    <main className="homework">
      <header className="bar">
        <InkButton tone="link" onPress={onBack}>
          もどる
        </InkButton>
      </header>
      <div className="intro">
        {first && <Pon form={save.courses[first.c].form} pose="stand" holding={null} />}
        <p role="status">{SAYS[step.name]}</p>
      </div>
      {step.name === 'choosing' && (
        <ul className="picks">
          {choices.map((choice) => (
            <li key={choice.k}>
              <InkButton tone="choice" onPress={() => void make(choice)}>
                <b>{teachingOf(choice)?.learned}</b>
                <br />
                <Mended choice={choice} />
              </InkButton>
            </li>
          ))}
        </ul>
      )}
      {step.name === 'failed' && (
        <InkButton tone="main" onPress={() => void make(step.choice)}>
          もう いちど
        </InkButton>
      )}
      {step.name === 'made' && (
        <>
          <img src={step.made.picture} alt="できあがった かみ" />
          <div className="after">
            <InkButton tone="main" onPress={() => void sendPdf(step.made.pdf, log?.date ?? '')}>
              PDFを おくる・ほぞんする
            </InkButton>
            <InkButton tone="link" onPress={() => setStep({ name: 'choosing' })}>
              ほかの もんだいに かえる
            </InkButton>
            <p className="for-parents">おうちの方へ：コンビニのコピー機では「A4・普通紙・白黒」を選んでください。</p>
          </div>
        </>
      )}
    </main>
  )
}
