// ログの箱を、本物の画面につなぐ
import { put, putError, send, startUnlessStopped } from './box'

export function keepLog() {
  startUnlessStopped()
  document.addEventListener('visibilitychange', () => {
    const hidden = document.visibilityState === 'hidden'
    put({ what: hidden ? 'hide' : 'show' })
    if (hidden) void send()
  })
  window.addEventListener('error', ({ error, lineno, colno }) => putError(error, lineno, colno))
  // 開いたことと、前に送れなかった分
  void send()
}
