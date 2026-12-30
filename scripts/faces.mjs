#!/usr/bin/env node
// アプリのアイコンと、Discord で話すポンの顔を、今の絵（src/parts/pictures/）から作り直す。使い方: npm run faces
// 絵を描き直した時と、話すポン（worker/pon.ts）を変えた時に流す。Discord は SVG を顔に使えないので、PNG にする
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const ICON = 'paku'
const TALKERS = ['sakasa', 'paku', 'fuku', 'kado']
const SIZE = 512
/** 丸く切り抜かれても、絵が欠けない大きさ */
const SAFE = 390
const FACE_SIZE = 256

const edge = (SIZE - SAFE) / 2
const faceOf = (id) => {
  const picture = readFileSync(`src/parts/pictures/${id}.svg`, 'utf8').trim()
  const inside = picture.replace('<svg ', `<svg x="${edge}" y="${edge}" width="${SAFE}" height="${SAFE}" `)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}"><rect width="${SIZE}" height="${SIZE}" fill="#ffef9a"/>${inside}</svg>\n`
}
const browser = await chromium.launch()
async function shoot(svg, size, path) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(
    `<style>body{margin:0}svg{display:block}body>svg{width:${size}px;height:${size}px}</style>${svg}`,
  )
  await page.screenshot({ path })
  await page.close()
}
mkdirSync('public/faces', { recursive: true })
writeFileSync('public/icon.svg', faceOf(ICON))
await shoot(faceOf(ICON), SIZE, 'public/icon.png')
for (const id of TALKERS) await shoot(faceOf(id), FACE_SIZE, `public/faces/${id}.png`)
await browser.close()
