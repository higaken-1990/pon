// 紙を絵にして、A4・1枚の PDF に包む。外の部品は使わない
import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { extraQuestionFor } from './extraQuestion'
import { wrapJpegAsPdf } from './pdf'
import { Sheet, type SheetProps } from './Sheet'
import css from './sheet.css?inline'

const WIDTH = 2480
const HEIGHT = 3508

const FONTS = [
  { family: 'Klee One', weight: 600, url: new URL('../../design/fonts/klee-one.woff2', import.meta.url) },
  { family: 'Yusei Magic', weight: 400, url: new URL('../../design/fonts/yusei-magic.woff2', import.meta.url) },
]

const dataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.addEventListener('load', () => resolve(String(reader.result)))
    reader.addEventListener('error', () => reject(reader.error))
    reader.readAsDataURL(blob)
  })

/** 絵の中からは外の字を読めないので、字の中身ごと css に書く。読めない字は、端末の字で出す */
async function fontFace({ family, weight, url }: (typeof FONTS)[number]) {
  try {
    const response = await fetch(url)
    if (!response.ok) return ''
    const data = await dataUrl(await response.blob())
    return `@font-face{font-family:'${family}';font-weight:${weight};src:url(${data}) format('woff2')}`
  } catch {
    return ''
  }
}

async function sheetMarkup(props: SheetProps) {
  // 画面が開いた時（useEffect）に呼ばれると、flushSync がその場で描かない。1つ待つと抜けられる
  await Promise.resolve()
  const holder = document.createElement('div')
  const root = createRoot(holder)
  flushSync(() => root.render(createElement(Sheet, props)))
  const sheet = holder.firstElementChild
  if (!sheet) throw new Error('紙が描けない')
  // 絵の中からは外の絵も読めないので、中身ごと書く
  await Promise.all(
    // 小さい絵は、組み立てた時に、もう中身ごと書いてある
    [...sheet.querySelectorAll('image:not([href^="data:"])')].map(async (image) => {
      const response = await fetch(image.getAttribute('href') ?? '')
      if (!response.ok) throw new Error('ポンの絵が読めない')
      image.setAttribute('href', await dataUrl(await response.blob()))
    }),
  )
  const markup = new XMLSerializer().serializeToString(sheet)
  root.unmount()
  return markup
}

async function picture(markup: string) {
  const fonts = (await Promise.all(FONTS.map(fontFace))).join('')
  const style = (fonts + css).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 793.7 1122.5">` +
    `<foreignObject width="794" height="1123"><style xmlns="http://www.w3.org/1999/xhtml">${style}</style>` +
    `${markup}</foreignObject></svg>`
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await image.decode()
  // 埋め込んだ字が使えるようになるまで待つ
  await new Promise((resolve) => setTimeout(resolve, 300))
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d')
  if (!context) throw new Error('紙を絵にできない')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, WIDTH, HEIGHT)
  context.drawImage(image, 0, 0, WIDTH, HEIGHT)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('紙を絵にできない'))), 'image/jpeg', 0.9),
  )
}

/** 選んだ1問から紙を作る。2つ目の問題は、ここで新しく出す */
export async function makeSheet(input: Omit<SheetProps, 'extra'>): Promise<{ picture: Blob; pdf: Blob }> {
  const jpeg = await picture(await sheetMarkup({ ...input, extra: extraQuestionFor(input.choice) }))
  const pdf = wrapJpegAsPdf(new Uint8Array(await jpeg.arrayBuffer()), WIDTH, HEIGHT)
  return { picture: jpeg, pdf }
}

/** 共有できれば共有し、だめなら保存する。共有をやめた時は何もしない */
export async function sendPdf(pdf: Blob, day: string): Promise<void> {
  const file = new File([pdf], `pon-${day}.pdf`, { type: 'application/pdf' })
  if (navigator.canShare?.({ files: [file] }))
    try {
      await navigator.share({ files: [file] })
      return
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
    }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
}
