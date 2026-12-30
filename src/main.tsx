import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './design/theme.css'
import { App } from './App'
import { Game } from './game/game'
import { loadSaveData } from './game/save'
import { SKILL_IDS } from './lessons'
import { keepMorning } from './morning'
import { keepLog } from './record'
import { browserStage } from './scenes/stage'

const root = document.getElementById('root')
if (!root) throw new Error('#root が無い')
const game = new Game(loadSaveData(SKILL_IDS), browserStage)
keepLog()
keepMorning(game)
// 公開する物にだけ sw.js がある。電波が無くても遊べるようにする
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  addEventListener('load', () => void navigator.serviceWorker.register('/sw.js'))
createRoot(root).render(
  <StrictMode>
    <App game={game} />
  </StrictMode>,
)
