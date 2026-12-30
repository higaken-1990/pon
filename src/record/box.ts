// ログを端末にためて、受け口に送る。初めて開いた端末は送る。「やめて」を選んだ端末だけが、箱を持たない
import { errorName, isDevice, isLine, MOST_LINES, type Line, type Note } from './log'

const STORAGE_KEY = 'pon-log'
/** 「やめて」を選んだ印。消すだけだと、次に開いた時に、また送り始める */
const STOPPED = 'off'
/** 電波が無いまま、これより多くたまったら、古い物から捨てる */
const MOST_KEPT = 3000

type Box = { device: string; next: number; lines: readonly Line[] }

function load(): Box | null {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (typeof stored !== 'object' || stored === null) return null
    const [device, next, lines] = ['device', 'next', 'lines'].map((name): unknown => Reflect.get(stored, name))
    if (!isDevice(device) || !Number.isSafeInteger(next)) return null
    // 前の版で書いた形が違っていたら、その行だけ捨てる
    return { device, next: Number(next), lines: Array.isArray(lines) ? lines.filter(isLine) : [] }
  } catch {
    return null
  }
}

function save(box: Box) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(box))
  } catch {
    // ためられなくても、遊びは続ける
  }
}

export const isSending = () => load() !== null

/** 起きたことを1つ足す。形の合わない物は、まとめて送った時に全部断られるので、入れない */
export function put(note: Note) {
  const box = load()
  if (!box) return
  const line: Line = { ...note, n: box.next, at: Date.now() }
  if (isLine(line)) save({ ...box, next: box.next + 1, lines: [...box.lines, line].slice(-MOST_KEPT) })
}

export const putStart = () =>
  put({ what: 'start', version: __VERSION__, width: Math.round(innerWidth), height: Math.round(innerHeight) })

export const putError = (error: unknown, line: number, column: number) =>
  put({ what: 'error', name: `${errorName(error)} ${line}:${column}` })

export function startSending() {
  if (isSending()) return
  save({ device: crypto.randomUUID(), next: 1, lines: [] })
  putStart()
}

/** 開いた時に呼ぶ。何も選んでいない端末は、ここから送る */
export function startUnlessStopped() {
  if (isNew()) startSending()
  else putStart()
}
function isNew() {
  try {
    return localStorage.getItem(STORAGE_KEY) === null
  } catch {
    return false
  }
}

/** 届いたら返事の番号、届かなければ 0 */
export const request = (path: '/api/log' | '/api/morning', method: 'POST' | 'DELETE', body: unknown) =>
  // keepalive: 画面を閉じた後も、送り終わるまで続ける
  fetch(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    keepalive: true,
  }).then(
    ({ status }) => status,
    () => 0,
  )

/** 頼まれた順に、1つずつ行う列を作る */
export function newQueue() {
  let last: Promise<unknown> = Promise.resolve()
  return <T>(act: () => Promise<T>): Promise<T> => {
    const mine = last.then(act)
    last = mine.catch(() => {})
    return mine
  }
}
/** 送ると消すが同時に動くと、消した後に、送りかけのログが届く */
const inOrder = newQueue()

/** 送ったログも、端末の番号も消し、次に開いた時も送らない。電波が無くて消せなければ false で、何も変えない */
export const stopSending = () => inOrder(stop)
async function stop(): Promise<boolean> {
  const box = load()
  if (!box) return true
  if ((await request('/api/log', 'DELETE', { device: box.device })) !== 204) return false
  localStorage.setItem(STORAGE_KEY, STOPPED)
  return true
}

/** たまっている物を送り、届いた分を消す */
export const send = () => inOrder(sendAll)
async function sendAll() {
  for (let box = load(); box && box.lines.length > 0; box = load()) {
    const { device } = box
    const lines = box.lines.slice(0, MOST_LINES)
    const status = await request('/api/log', 'POST', { device, lines })
    // 400 は、何度送っても通らない。残しておくと、後の物まで送れなくなる
    if (status !== 204 && status !== 400) return
    const end = lines.at(-1)?.n ?? 0
    const now = load()
    if (now?.device === device) save({ ...now, lines: now.lines.filter(({ n }) => n > end) })
  }
}
