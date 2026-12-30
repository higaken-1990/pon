// しゅくだいの紙1枚（A4）。絵にするので、見た目は sheet.css だけで決まる
import type { FormId } from '../../game/growth'
import type { HomeworkLog, SheetChoice } from '../../game/homework'
import { THING_NAMES } from '../../game/lines'
import { COURSES } from '../../lessons'
import { forFirstGrade } from '../../lessons/kana'
import { plain } from '../../lessons/rich'
import type { ColumnQuestion, Digit, Rich, ThinkingQuestion } from '../../lessons/types'
import { Figure } from '../../parts/Figure'
import { Pon } from '../../parts/Pon'
import { RichText } from '../../parts/RichText'
import { answerText, spelled, type ExtraQuestion } from './extraQuestion'

export type SheetProps = {
  log: HomeworkLog
  choice: SheetChoice
  extra: ExtraQuestion
  /** いままでに全部で助けた数 */
  total: number
  form: FormId | 'egg'
}

/** 1年生コースかどうかで、言葉を選ぶ */
type Words = { say: (easy: string, usual: string) => string; read: (rich: Rich) => Rich }

const wordsFor = (firstGrade: boolean): Words => ({
  say: (easy, usual) => (firstGrade ? easy : usual),
  read: (rich) => {
    if (!firstGrade) return rich
    if (typeof rich === 'string') return forFirstGrade(rich)
    return rich.map((part) => {
      if (typeof part === 'string') return forFirstGrade(part)
      return part.type === 'label' ? { ...part, text: forFirstGrade(part.text) } : part
    })
  },
})

const PAW = ({ retried }: { retried: boolean }) => (
  <svg viewBox="0 0 24 24" fill={retried ? '#fff' : '#1f2328'} stroke="#1f2328" strokeWidth="1.6">
    <ellipse cx="4.5" cy="11" rx="2.4" ry="3.2" />
    <ellipse cx="9.3" cy="5.6" rx="2.5" ry="3.4" />
    <ellipse cx="14.7" cy="5.6" rx="2.5" ry="3.4" />
    <ellipse cx="19.5" cy="11" rx="2.4" ry="3.2" />
    <path d="M12 11.500c3.500 0 6.500 3.800 6.500 6.800 0 2.300-1.700 3.200-3.300 3.200-1.300 0-2-.6-3.200-.6s-1.900.6-3.200.6c-1.600 0-3.300-.9-3.300-3.200 0-3 3-6.800 6.500-6.800z" />
  </svg>
)

/** 足あとは、数が多いほど小さくする。99 まで */
const PAW_SIZES: readonly [number, string][] = [
  [7, 'xl'],
  [16, 'l'],
  [30, 'm'],
  [60, 's'],
]

function Paws({ log }: { log: HomeworkLog }) {
  const size = PAW_SIZES.find(([most]) => log.entries.length <= most)?.[1] ?? 'xs'
  return (
    <div className="k-paws" data-size={size}>
      {log.entries.slice(0, 99).map((entry, i) => (
        <PAW key={i} retried={Boolean(entry.r)} />
      ))}
    </div>
  )
}

/** 筆算。cells は右の位から。circled の欄を丸で囲む */
function Column({ question, cells, circled }: { question: ColumnQuestion; cells: readonly Digit[]; circled?: number }) {
  const rows = [
    ['', question.a],
    [question.operator, question.b],
  ] as const
  return (
    <div className="k-hs">
      {rows.flatMap(([sign, number]) =>
        [sign, ...Array<string>(4 - String(number).length).fill(''), ...String(number)].map((text, i) => (
          <i key={`${sign}${i}`}>{text}</i>
        )),
      )}
      {[4, 3, 2, 1, 0].map((place) => (
        <i key={place} className={circled === place ? 'k-a k-x' : 'k-a'}>
          {cells[place]?.digit ?? ''}
        </i>
      ))}
    </div>
  )
}

/** 国語の文や式。mark があれば、まちがえた所に線を引く */
function Written({
  question,
  lines,
  mark: Mark,
  words,
}: {
  question: ThinkingQuestion
  lines: ThinkingQuestion['good']
  mark?: 's' | 'b'
  words: Words
}) {
  return (
    <div className={question.layout === 'sentence' ? 'k-tx k-bun' : 'k-tx k-yoko'}>
      {lines.map((line, i) => {
        const text = <RichText key={i} text={words.read(line.text)} />
        return Mark && i === question.wrongAt ? <Mark key={i}>{text}</Mark> : text
      })}
    </div>
  )
}

/** いちばん見せたい問題の、ポンの考えと教えた考え */
function Taught({ question, words }: { question: SheetChoice['v']['question']; words: Words }) {
  const ponTag = <span className="k-tg">ポン</span>
  const taughtTag = <span className="k-tg">{words.say('おしえた', '教えた')}</span>
  if (question.form === 'column' || question.layout !== 'rows') {
    const wrong =
      question.form === 'column' ? question.good.findIndex((d, i) => d.digit !== question.pon[i]?.digit) : -1
    return (
      <div className="k-cmp">
        <div>
          {ponTag}
          {question.form === 'column' ? (
            <Column question={question} cells={question.pon} circled={wrong} />
          ) : (
            <Written question={question} lines={question.pon} mark="s" words={words} />
          )}
        </div>
        <i>→</i>
        <div>
          {taughtTag}
          {question.form === 'column' ? (
            <Column question={question} cells={question.good} />
          ) : (
            <Written question={question} lines={question.good} mark="b" words={words} />
          )}
        </div>
      </div>
    )
  }
  return (
    <ol>
      {question.good.flatMap((line, i) => {
        const text = <RichText text={words.read(line.text)} />
        if (i !== question.wrongAt)
          return (
            <li key={i}>
              <em>{i + 1}</em>
              <span>{text}</span>
            </li>
          )
        return [
          <li key="pon">
            <em>{i + 1}</em>
            <span>
              {ponTag}
              <s>
                <RichText text={words.read(question.pon[i]?.text ?? '')} />
              </s>
            </span>
          </li>,
          <li key="taught">
            <em />
            <span>
              {taughtTag}
              <b>{text}</b>
            </span>
          </li>,
        ]
      })}
    </ol>
  )
}

/** 聞く問題は、声の代わりに英文を書く。図は出さない */
function Story({ story, english, note, words }: { story: Rich; english?: string; note?: string; words: Words }) {
  return (
    <p>
      <RichText text={words.read(story)} />
      {english !== undefined && (
        <>
          <br />
          <span className="k-en">{spelled(english)}</span>
          {note}
        </>
      )}
    </p>
  )
}

function Picture({ question, thing }: { question: SheetChoice['v']['question']; thing: string }) {
  if (question.form === 'column' || question.listening || !question.figure) return null
  // 文章は縦書きの紙の形にするので、画面の部品を使わずにここで描く
  if (question.figure.type === 'passage')
    return (
      <p className="k-para">
        {question.figure.text.match(/[^。？！]+[。？！]*」?/g)?.map((sentence, i) => (
          <span key={i}>{sentence}</span>
        ))}
      </p>
    )
  // 知らない名前の品物は、最初の品物の絵にする
  return <Figure figure={question.figure} thing={THING_NAMES.find((name) => name === thing) ?? THING_NAMES[0]} />
}

/** 2つ目の問題。子どもが丸つけをする */
function Extra({ extra, form, words }: { extra: ExtraQuestion; form: FormId | 'egg'; words: Words }) {
  const { question, thing } = extra
  const written = question.form === 'column' || question.layout !== 'rows'
  return (
    <div className="k-q">
      <h2>
        {words.say(
          'ポンが もう 1もん といたよ。まるつけを してね',
          'ポンが もう1問 といたよ。赤ペンで 丸つけを してね',
        )}
      </h2>
      {question.form === 'thinking' && (
        <Story
          story={question.story}
          {...(question.listening && { english: question.listening.english })}
          note="（おうちの人に 読んで もらってね）"
          words={words}
        />
      )}
      <div className="k-bd">
        {question.form === 'column' ? (
          <Column question={question} cells={question.pon} />
        ) : (
          <>
            <Picture question={question} thing={thing} />
            {written ? (
              <Written question={question} lines={question.pon} words={{ ...words, read: (rich) => rich }} />
            ) : (
              <ol>
                {question.pon.map((line, i) => (
                  <li key={i}>
                    <em>{i + 1}</em>
                    <span>
                      <RichText text={words.read(line.text)} />
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
        {written && (
          <>
            <div className="k-me2">
              <Pon form={form} pose="stand" holding={null} />
              {words.say('あってる？ ちがったら ただしく かいてね', 'あってる？ ちがったら 正しく 書いてね')}
            </div>
            {question.form === 'column' ? (
              <div className="k-hs k-gr">
                {Array.from({ length: 15 }, (_, i) => (
                  <i key={i} />
                ))}
              </div>
            ) : (
              <div className={question.layout === 'sentence' ? 'k-wr k-wr-bun' : 'k-wr'} />
            )}
          </>
        )}
      </div>
      {!written && (
        <p className="k-an">
          {words.say('へんな ばんごう', 'へんな 番号')}
          <span />
          {words.say('ただしくは', '正しくは')}
          <span />
        </p>
      )}
    </div>
  )
}

/** 分の読み方 */
const minuteUnit = (minute: number) => ([2, 5, 7, 9].includes(minute % 10) ? 'ふん' : 'ぷん')

const skillName = (id: string) =>
  Object.values(COURSES)
    .flatMap(({ skills }) => skills)
    .find((skill) => skill.id === id)?.teaching.learned ?? ''

function Record({ log, total, words }: { log: HomeworkLog; total: number; words: Words }) {
  const counts = new Map<string, number>()
  for (const { k } of log.entries) counts.set(k, (counts.get(k) ?? 0) + 1)
  const most = [...counts].toSorted((a, b) => b[1] - a[1]).slice(0, 5)
  const count = log.entries.length
  const names = most.map(([id, times]) => ({ id, times, name: words.read(skillName(id)) }))
  // 「ぜんぶで」が並ぶと一覧の幅が減る。名前が長い日は、字を小さくして枠に入れる
  const tight = total > count && names.reduce((sum, { name }) => sum + plain(name).length + 3, 0) > 30
  return (
    <div className="k-cnt">
      <p>
        {words.say('きょう', '今日')}
        <b>{count}</b>
        {words.say('もん おしえた！', '問 教えた！')}
      </p>
      <Paws log={log} />
      <p className="k-l" data-tight={tight || undefined}>
        <span>
          {names.map(({ id, times, name }) => (
            <span key={id}>
              <RichText text={name} />
              <small>×{times}</small>
            </span>
          ))}
          {counts.size > 5 && <span>ほか {counts.size - 5}しゅるい</span>}
        </span>
        {total > count && (
          <b>
            {words.say('いままでに ぜんぶで', '今までに 全部で')}
            {tight ? <br /> : ' '}
            {total}
            {words.say('もん', '問')}
          </b>
        )}
      </p>
    </div>
  )
}

const SUBJECTS = {
  sansu: ['さんすう', '算数'],
  kokugo: ['こくご', '国語'],
  eigo: ['外国語活動', '外国語活動'],
} as const

function Top({ log, words }: { log: HomeworkLog; words: Words }) {
  const { say } = words
  const start = new Date(log.startedAt)
  const hour = start.getHours()
  const minute = start.getMinutes()
  const spent = Math.max(1, Math.round(log.playedMs / 60_000))
  const subjects = new Map<number, string[]>()
  for (const id of new Set(log.entries.map(({ c }) => c))) {
    const { grade, subject } = COURSES[id]
    const [easy, usual] = SUBJECTS[subject]
    subjects.set(grade, [...(subjects.get(grade) ?? []), say(easy, usual)])
  }
  return (
    <div className="k-top">
      <h1>{say('ポンに おしえた きろく', 'ポンに 教えた きろく')}</h1>
      <p className="k-na">{say('なまえ', '名前')}</p>
      <p>
        {`${start.getMonth() + 1}月${start.getDate()}日（${'日月火水木金土'[start.getDay()]}）　`}
        {`${hour < 12 ? say('ごぜん', '午前') : say('ごご', '午後')}${hour % 12 || 12}${say('じ', '時')}`}
        {minute === 30 ? say('はん', '半') : `${minute}${say(minuteUnit(minute), '分')}`}
        {`から ${spent}${say(`${minuteUnit(spent)}かん`, '分間')} やったよ`}
      </p>
      <p>{[...subjects].map(([grade, names]) => `${grade}年生 ${names.join('・')}`).join('・')}</p>
    </div>
  )
}

export function Sheet({ log, choice, extra, total, form }: SheetProps) {
  const { v, c } = choice
  const words = wordsFor(COURSES[c].grade === 1)
  const { say, read } = words
  const english = v.question.form === 'thinking' ? v.question.listening?.english : undefined
  return (
    <div className="k-sheet" lang="ja">
      <small className="k-cm">✂ ノートに はる ときは、点線で 切ってね（B5の ノートに 入る 大きさ）</small>
      <div className="k-cut">
        <Top log={log} words={words} />
        <p className="k-me">
          <b>めあて</b>
          {say(
            'ポンの まちがいを 見つけて、わけを おしえる。',
            'ポンの まちがいを 見つけて、どうして そうなるか せつ明する。',
          )}
        </p>
        <Record log={log} total={total} words={words} />
        <div className="k-q">
          <h2>{say('いちばん 見せたい もんだい', 'いちばん 見せたい 問題')}</h2>
          <Story story={v.story} {...(english !== undefined && { english })} words={words} />
          <div className="k-bd">
            <Picture question={v.question} thing={v.thing} />
            <Taught question={v.question} words={words} />
          </div>
          <p className="k-why">
            <b>わけ</b>
            <RichText text={read(spelled(v.reason))} />
          </p>
        </div>
        <Extra extra={extra} form={form} words={words} />
        <div>
          <h2>
            ふりかえり<small>{say('わかった ことを、ポンに ひとこと', '今日 分かった ことを、ポンに ひとこと')}</small>
          </h2>
          <p className="k-li">ポンへ</p>
          <p className="k-li" />
          <p className="k-li" />
        </div>
      </div>
      <p className="k-ft">
        おうちの方へ　丸つけの答え：{answerText(extra.question)}
        。足あとは1問に1つで、ぬってあるのは1回で教えられた問題、線だけのは考えなおして教えられた問題です。
        <br />
        「ポンの
        やらかし」で遊んだ記録から作りました。めあてと記録はアプリが、名前・丸つけ・ふりかえりはお子さんが書きます。
      </p>
    </div>
  )
}
