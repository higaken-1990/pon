// 画面を、大きさと読みやすさで見る
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type axe from 'axe-core'
import type { Page } from 'playwright'

declare const window: { axe: typeof axe }
const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

/** 今の画面の困った所を、全部集める */
export async function lookOver(page: Page): Promise<string[]> {
  await page.waitForTimeout(300)
  // ハンコのように縮みながら出る物は、止まってから測る。混んだ機械では、決まった秒数では足りない
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((each) => Number.isFinite(each.effect?.getComputedTiming().endTime))
        .map((each) => each.finished),
    ),
  )
  await page.evaluate(axeSource)
  const unreadable = await page.evaluate(async () => {
    const { violations } = await window.axe.run(document, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'],
    })
    return violations.map(({ id, nodes }) => `${id} ${nodes[0]?.html.slice(0, 80)}`)
  })
  return [...new Set([...(await page.evaluate(findTroubles)), ...unreadable])]
}

/** 画面から出た物、押しにくい物、小さい字、切れた字、重なった物。画面の中で動くので、ほかの物を使わないこと */
function findTroubles(): string[] {
  const found: string[] = []
  const seen = (element: HTMLElement) =>
    element.offsetParent !== null && getComputedStyle(element).visibility !== 'hidden'
  const named = (element: HTMLElement) => `「${(element.ariaLabel ?? element.innerText).slice(0, 20)}」`
  // 図鑑の一覧と宿題の紙は、中を送って見る。歩くポンは動いている。表紙のポンは、押す所の近くに居るので測る
  const moving = '.walk, .play .poke, .book ul, .homework'
  const top = document.querySelector('dialog[open]') ?? document
  const all = (selector: string) =>
    [...top.querySelectorAll<HTMLElement>(selector)].filter((element) => seen(element) && !element.closest(moving))

  for (const element of all('button, h1, h2, p, .about, .ink-button > span')) {
    const box = element.getBoundingClientRect()
    if (box.left < -6 || box.right > innerWidth + 6 || box.top < -2 || box.bottom > innerHeight + 2)
      found.push(`画面から出た ${named(element)}`)
    if (element.tagName === 'BUTTON' && Math.min(box.width, box.height) < 43.5)
      found.push(`押す所が小さい ${named(element)}`)
    if (getComputedStyle(element).display !== 'inline' && element.scrollWidth > element.clientWidth + 3)
      found.push(`字が切れた ${named(element)}`)
  }
  for (const text of all('p, .about span, .ink-button > span'))
    if (text.innerText.trim() && Number.parseFloat(getComputedStyle(text).fontSize) < 14)
      found.push(`字が小さい ${named(text)}`)
  const blocks = all(
    '.about, .course .links, .cover footer .links, .cover h1, .subjects, .after, .tally > *, .count, .grown, .bubble, .stroll p, .stroll button',
  ).filter((element) => element.tagName === 'BUTTON' || element.innerText.trim())
  blocks.forEach((one, index) => {
    const a = one.getBoundingClientRect()
    for (const other of blocks.slice(index + 1)) {
      if (one.contains(other)) continue
      const b = other.getBoundingClientRect()
      const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left)
      const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
      if (wide > 4 && high > 4) found.push(`重なった ${named(one)} ${named(other)}`)
    }
  })
  if (document.documentElement.scrollHeight > innerHeight + 1) found.push('画面がスクロールする')
  return found
}
