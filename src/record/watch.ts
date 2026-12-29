// 遊びの進行を外から見て、1問ごとの遊び方を記録にする。進行（game.ts）は、見られていることを知らない
import type { Game, Page } from '../game/game'
import type { CourseId } from '../lessons/types'
import { LONGEST_SECONDS, type PhaseName, type Play } from './plays'

type Watching = {
  page: Page
  course: CourseId
  /** 今の場面を数え始めた時刻 */
  since: number
  ms: Map<PhaseName, number>
  circle: number
  used: Play['used']
  /** 「おわる」の前にいた場面 */
  end: PhaseName
}

const toPlay = ({ page, course, ms, circle, used, end }: Watching): Play => ({
  course,
  skill: page.skill.id,
  seconds: Object.fromEntries(
    [...ms].map(([phase, spent]) => [phase, Math.min(Math.round(spent / 1000), LONGEST_SECONDS)]),
  ),
  misses: { circle: Math.min(circle, 99), answer: page.triedChoices.length, reason: page.triedReasons.length },
  used,
  byChild: page.byChild,
  end,
})

/** 問題が替わるか、画面が隠れるたびに、onPlay に渡す。同じ問題をもう一度渡す時は again が true */
export function watchGame(game: Game, now: () => number, onPlay: (play: Play, again: boolean) => void) {
  let watching: Watching | null = null
  let told = false

  const count = () => {
    if (!watching) return
    const { page, ms, since } = watching
    ms.set(page.phase, (ms.get(page.phase) ?? 0) + now() - since)
    watching.since = now()
  }
  const tell = () => {
    if (!watching) return
    count()
    onPlay(toPlay(watching), told)
    told = true
  }
  const look = () => {
    const { page, course } = game.getState()
    if (watching && page?.id !== watching.page.id) {
      tell()
      watching = null
    }
    if (!page || !course) return
    if (!watching) {
      told = false
      const used = { hold: false, fast: false, reread: false }
      watching = { page, course, since: now(), ms: new Map(), circle: 0, used, end: page.phase }
      return
    }
    if (page.phase !== watching.page.phase) count()
    const { page: before, used } = watching
    if (page.phase === 'waiting' && page.say.pose === 'no' && page.say.id !== before.say.id) watching.circle++
    watching.used = {
      hold: used.hold || page.phase === 'waiting',
      fast: used.fast || page.fast,
      // 答えを出してしまった後は、ポンが自分から読み直す
      reread: used.reread || (page.reading?.part === 'line' && page.phase !== 'lost'),
    }
    if (page.phase !== 'goodbye') watching.end = page.phase
    watching.page = page
  }
  game.subscribe(look)

  return {
    /** 画面が隠れた。戻って来ないかもしれないので、途中の記録も渡す */
    hide: tell,
    /** 画面が戻った。隠れていた間は数えない */
    show() {
      if (watching) watching.since = now()
    },
  }
}
