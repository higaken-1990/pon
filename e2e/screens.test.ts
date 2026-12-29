// 遊ぶ所のほかの画面も、4つの大きさで、はみ出さず、押せて、読めること。遊ぶ所は src/scenes/play/layout.test.tsx が測る
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type axe from 'axe-core'
import { expect, test } from 'vitest'
import { sitDown, useBrowser } from './child'
import { findTroubles } from './look'

declare const window: { axe: typeof axe }

useBrowser()
const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

const fresh = { known: [], saved: 0, n: 0, f: 0, p: 0, form: 'chibi', got: ['chibi'] }
/** 次の1問で、おやつをもらって2段目に育つ */
const beforeSnack = { ...fresh, known: ['tasu'], saved: 7, n: 7, form: 'megane', got: ['chibi', 'megane'] }
/** 次の1問の後に、たまごを選べる */
const last = { ...fresh, known: ['tasu'], saved: 20, n: 20, form: 'maho', got: ['chibi', 'megane', 'maho'] }

test.concurrent.for([
  ['タブレットの縦', 800, 1180],
  ['タブレットの横', 1180, 760],
  ['スマホ', 390, 760],
  ['小さいスマホ', 360, 640],
] as const)('%s', async ([, width, height]) => {
  const child = await sitDown({
    size: { width, height },
    save: JSON.stringify({ '1': beforeSnack, '3': last, k1: beforeSnack, k3: fresh, e3: beforeSnack }),
  })
  const { page, press, until } = child
  const found: string[] = []
  const look = async (name: string) => {
    await page.waitForTimeout(300)
    await page.evaluate(axeSource)
    const unreadable = await page.evaluate(async () => {
      const { violations } = await window.axe.run(document, {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'],
      })
      return violations.map(({ id, nodes }) => `${id} ${nodes[0]?.html.slice(0, 80)}`)
    })
    const troubles = await page.evaluate(findTroubles)
    found.push(...[...new Set([...troubles, ...unreadable])].map((trouble) => `${name}: ${trouble}`))
  }

  await look('表紙')
  await press('1年生コースを さいしょから')
  await look('けす前の確かめ')
  await press('やめる')
  await press('こくご')
  await look('表紙のこくご')
  await press('えいご')
  await press(/えいごの 声を ためす/)
  await look('表紙のえいご')
  await press('さんすう')
  await press('1年生コースの ポンずかん')
  await look('図鑑')
  await press('とじる')

  await press(/^1年生コース 1年生で/)
  await child.teach()
  await press('かわりに かいて もらう')
  await until('snack')
  await look('おやつ')
  await press('たこやき')
  await until('ready')
  await look('育った後')
  await press('おわる')
  await look('おわり')
  await press('しゅくだいの かみを つくる')
  await look('宿題を選ぶ')
  await page.locator('.picks button').first().click()
  await page.locator('.homework img').waitFor()
  await look('宿題の紙')
  await press('もどる')
  await press('ひょうしへ')

  await press(/^3年生コース 3年生で/)
  await child.teach()
  await press('かわりに かいて もらう')
  await until('ready')
  await look('たまごを選べる時')

  expect(found).toEqual([])
  await child.leave()
})
