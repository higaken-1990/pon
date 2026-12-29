// テスト用。前の版の「助けた後」と「たまご」と「ゲージ」を、画面を空にして動かす
import { between, oldGame } from '../../test/old'

export type OldState = {
  known: string[]
  saved: number
  n: number
  f: number
  p: number
  form: string
  got: string[]
}

/** 画面や音の関数は、何もしないものに置き換える */
const SCREEN = `
let phase='',run=0,combo=0,calls=[];
const q={},talk=0,wait=async()=>{},document={querySelectorAll:()=>[]},element={className:'',innerHTML:'',setAttribute(k,v){this[k]=v}},$=()=>element;
const [jot,save,rain,confetti,tone,head,stamp,say,ctl,NEXT,born]=Array(11).fill(()=>{});
const flick=async()=>false,deal=a=>a[0],LADDER=[1,1,1,1,1,1],FISH='',SUIT='',THINGS=[{},{},{s:''}];
`

const play = new Function(
  'S',
  'acted',
  'FORM',
  'NEED',
  'LAST',
  'child',
  'LINE',
  `${SCREEN}
async function done${between('async function done', 'async function flick')}
const become${between('const become', '// ゆっくり考えたい')}
function gauge${between('function gauge', '\n')}
return {
  async done(){ const grown=grow; let to; grow=async k=>{to=k}; await done(); grow=grown; return phase==='snack'?'snack':to },
  async egg(){ await egg() },
  gauge(){ gauge(); return element },
}`,
)

type OldPlay = {
  done: () => Promise<string | undefined>
  egg: () => Promise<void>
  gauge: () => { innerHTML: string }
}

export const oldPlay = (state: OldState, acted: boolean): OldPlay =>
  play(state, acted, oldGame.FORM, oldGame.NEED, oldGame.LAST, oldGame.child, oldGame.LINE)
