import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './design/theme.css'
import { App } from './App'
import { Game } from './game/game'
import { takeOverSave } from './game/moving'
import { keepOldSave, loadSaveData } from './game/save'
import { SKILL_IDS } from './lessons'
import { keepRecord } from './record'
import { browserStage } from './scenes/stage'

const root = document.getElementById('root')
if (!root) throw new Error('#root が無い')
takeOverSave(SKILL_IDS)
keepOldSave()
const game = new Game(loadSaveData(SKILL_IDS), browserStage)
keepRecord(game)
createRoot(root).render(
  <StrictMode>
    <App game={game} />
  </StrictMode>,
)
