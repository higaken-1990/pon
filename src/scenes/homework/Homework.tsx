import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { isMember, sendSheet, type Sent } from '../../family'
import { dayOf, helpedBy, sheetChoices, sheetDays, type HomeworkLog, type SheetChoice } from '../../game/homework'
import type { SaveData } from '../../game/save'
import { COURSES } from '../../lessons'
import { InkButton } from '../../parts/InkButton'
import { Pon } from '../../parts/Pon'
import { RichText } from '../../parts/RichText'
import { effects } from '../../sound/audio'
import { speak } from '../../sound/voice'
import { makeSheet, sendPdf } from './makePdf'
import { shown } from './morningSheet'

type Made = { picture: string; pdf: Blob }
type Step =
  | { name: 'choosing' }
  | { name: 'making' }
  | { name: 'failed'; choice: SheetChoice }
  | { name: 'made'; made: Made }

const SAYS = {
  choosing: 'どれを いちばん 先生に 見せたい？ ポンは ぜんぶ じまんしたい！',
  making: 'かみに かいて いるよ… まってね！',
  makingPast: 'おはよう、せんせい！ まえの がんばりを、いま かみに かいて いるよ…',
  failed: 'あれれ、かみが やぶけちゃった。もう いちど やってみて！',
  made: 'できた！ つづきは、かみに かいてね。せんせい！',
}

/** 招待した人へ送る所。idle: まだ送っていない */
type Mail = Sent | 'idle' | 'sending'
const MAIL_SAYS: Readonly<Record<Mail, string>> = {
  idle: SAYS.made,
  sending: 'できた！ いま、おうちの人に とどけて いるよ…',
  sent: 'おうちの人に とどけたよ！ つづきは、かみに かいてね。せんせい！',
  later: 'かみは できたけど、とどけられなかった…。もう いちど おしてみて！',
  never: 'かみは できたけど、とどけさきが みつからない…。おうちの人に いってね！',
}

/** 「きょう」「きのう」「12月27日」 */
function dayName({ date, startedAt }: HomeworkLog, now = new Date()) {
  if (date === dayOf(now)) return 'きょう'
  if (date === dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return 'きのう'
  const day = new Date(startedAt)
  return `${day.getMonth() + 1}月${day.getDate()}日`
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

type Props = {
  save: SaveData
  /** 初めに見せる日 */
  first: HomeworkLog
  /** 選ぶのを待たずに、考えなおした問題（無ければ最後の問題）で作り始める */
  auto?: boolean
  onBack: () => void
}

/** しゅくだいの紙。1問を選ぶと、A4の PDF になる */
export function Homework({ save, first, auto = false, onBack }: Props) {
  const [step, setStep] = useState<Step>(auto ? { name: 'making' } : { name: 'choosing' })
  const [log, setLog] = useState(first)
  const alive = useRef(true)
  /** 今の画面が、届くのを待っている紙 */
  const latest = useRef<Blob | null>(null)
  const choices = sheetChoices(log)
  const [mail, setMail] = useState<Mail>('idle')
  const says = step.name === 'made' ? MAIL_SAYS[mail] : SAYS[auto && step.name === 'making' ? 'makingPast' : step.name]
  useEffect(() => {
    void speak(says)
  }, [says])
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  const draw = async (choice: SheetChoice): Promise<Step> => {
    effects.pencil()
    try {
      const { form } = save.courses[choice.c]
      const { picture, pdf } = await makeSheet({ log, choice, total: helpedBy(log, save), form })
      return { name: 'made', made: { picture: URL.createObjectURL(picture), pdf } }
    } catch {
      return { name: 'failed', choice }
    }
  }
  const mailTo = async (pdf: Blob) => {
    latest.current = pdf
    setMail('sending')
    const result = await sendSheet(pdf, log.date)
    // 届くまでの間に、ほかの問題の紙に替えたかもしれない
    if (alive.current && latest.current === pdf) setMail(result)
    return result
  }
  const show = (next: Step) => {
    if (!alive.current) return
    latest.current = null
    setMail('idle')
    setStep(next)
    if (next.name !== 'made') return
    effects.fanfare()
    if (!auto || log !== first) return
    // 届けられなかった日は、覚えない。次に開いた時に、もう一度作って届ける
    if (isMember()) void mailTo(next.made.pdf).then((result) => result !== 'later' && shown(first))
    else shown(first)
  }
  const make = (choice: SheetChoice) => {
    setStep({ name: 'making' })
    void draw(choice).then(show)
  }
  const begin = useEffectEvent(() => {
    const best = choices.findLast(({ r }) => r) ?? choices.at(-1)
    if (auto && best) void draw(best).then(show)
  })
  useEffect(() => begin(), [])
  const [top] = choices
  const canMail = isMember()
  return (
    <main className="homework">
      <header className="bar">
        <InkButton tone="link" onPress={onBack}>
          もどる
        </InkButton>
      </header>
      <div className="intro">
        {top && <Pon form={save.courses[top.c].form} pose="stand" holding={null} />}
        <p role="status">{says}</p>
      </div>
      <h1>{dayName(log)}の かみ</h1>
      {step.name === 'choosing' && (
        <ul className="picks">
          {choices.map((choice) => (
            <li key={choice.k}>
              <InkButton tone="choice" onPress={() => make(choice)}>
                <b>{teachingOf(choice)?.learned}</b>
                <br />
                <Mended choice={choice} />
              </InkButton>
            </li>
          ))}
        </ul>
      )}
      {step.name === 'choosing' && (
        <div className="links">
          {sheetDays(save)
            .filter(({ date }) => date !== log.date)
            .map((day) => (
              <InkButton key={day.date} tone="link" onPress={() => setLog(day)}>
                {dayName(day)}の かみに する
              </InkButton>
            ))}
        </div>
      )}
      {step.name === 'failed' && (
        <InkButton tone="main" onPress={() => make(step.choice)}>
          もう いちど
        </InkButton>
      )}
      {step.name === 'made' && (
        <>
          <img src={step.made.picture} alt="できあがった かみ" />
          <div className="after">
            {canMail && (
              <InkButton
                tone="main"
                disabled={mail === 'sending' || mail === 'sent'}
                onPress={() => void mailTo(step.made.pdf)}
              >
                {mail === 'sent' ? 'とどけたよ！' : 'おうちの人に とどける'}
              </InkButton>
            )}
            <InkButton tone={canMail ? 'choice' : 'main'} onPress={() => void sendPdf(step.made.pdf, log.date)}>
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
