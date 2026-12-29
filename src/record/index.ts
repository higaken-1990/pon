// 記録係を、本物の画面につなぐ
import type { Game } from '../game/game'
import { putError, putPlay, send } from './box'
import { watchGame } from './watch'

export function keepRecord(game: Game) {
  const watcher = watchGame(game, () => performance.now(), putPlay)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') return watcher.show()
    watcher.hide()
    void send()
  })
  window.addEventListener('error', ({ error, lineno, colno }) => putError(error, lineno, colno))
  // 前に送れなかった分
  void send()
}
