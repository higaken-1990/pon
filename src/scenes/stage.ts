// 遊びの進行が外に頼むこと（声・音・待ち時間・保存）を、本物につなぐ
import type { Stage } from '../game/game'
import { storeSaveData } from '../game/save'
import { put } from '../record/box'
import { effects, music } from '../sound/audio'
import { hush, speak } from '../sound/voice'

export const browserStage: Stage = {
  speak,
  hush,
  sound(name, value = 1) {
    if (name === 'combo' || name === 'morph') effects[name](value)
    else effects[name]()
  },
  music: (scene, tension) => music.set(scene, tension),
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now: () => new Date(),
  calm: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  store: storeSaveData,
  note: put,
}
