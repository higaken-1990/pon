// 次に遊ぶ日の最初に、前の日の紙を1度だけ自動で出す
import { dayOf, sheetDays, type HomeworkLog } from '../../game/homework'
import type { SaveData } from '../../game/save'

/** 自動で出し終えた、いちばん新しい日 */
const STORAGE_KEY = 'pon-paper'

/** まだ自動で出していない、きょうより前の日。無ければ null */
export function sheetToShow(save: SaveData, now = new Date()): HomeworkLog | null {
  const day = sheetDays(save).find(({ date }) => date < dayOf(now))
  try {
    return day && day.date > (localStorage.getItem(STORAGE_KEY) ?? '') ? day : null
  } catch {
    return null
  }
}

/** 紙が出来てから覚える。途中で閉じた時は、次に開いた時にもう一度出す */
export function shown({ date }: HomeworkLog): void {
  try {
    localStorage.setItem(STORAGE_KEY, date)
  } catch {
    // 覚えられなくても、紙は見せる
  }
}
