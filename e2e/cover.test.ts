// 表紙を歩き回る ポン。脇役なので、押す所は1つも動かさず、ふさがない
import { expect, test } from 'vitest'
import { COVER_MURMURS, CRACKING, EGG_MURMURS, MURMURS, POKE_REPLIES } from '../src/game/lines'
import { sitDown, useBrowser, type Child } from './child'

useBrowser()

const fresh = { known: [], saved: 0, n: 0, f: 0, p: 0, b: 0, form: 'egg', got: [] }
const grown = { ...fresh, known: ['tasu'], saved: 30, n: 30, form: 'kirekawa', got: ['kirekawa'] }
/** 3年生コースで育てた子。こくごは、まだたまご */
const save = JSON.stringify({ '1': fresh, '3': grown, k1: fresh, k3: fresh, e3: fresh })

const animation = (child: Child, selector: string) =>
  child.page.locator(selector).evaluate((element) => {
    const { animationName, animationPlayState } = getComputedStyle(element)
    return `${animationName} ${animationPlayState}`
  })
const spoken = (child: Child) => child.page.locator('.stroll p:not(:empty)')

test('育てたポンが歩いて つぶやき、つつくと 返事をする', async () => {
  const child = await sitDown({ save })
  const { page, press } = child
  const picture = (selector: string) => page.locator(`${selector} image`).getAttribute('href')
  expect(await picture('.stroll')).toBe(await picture('.course:nth-child(2)'))
  expect(await animation(child, '.stroll button')).toBe('cover-stroll running')

  const line = await spoken(child).innerText()
  expect([...COVER_MURMURS, ...MURMURS]).toContain(line)
  // 勝手に変わる文は、読み上げに割りこませない
  expect((await page.getByRole('status').allInnerTexts()).join('')).toBe('')

  // 歩いている物は、止まるのを待たずに押す
  await page.getByRole('button', { name: 'ポンを つつく' }).click({ force: true })
  expect(POKE_REPLIES).toContain(await page.getByRole('status').innerText())

  await press('こくご')
  expect(await animation(child, '.stroll button')).toBe('sway running')
  expect([...EGG_MURMURS]).toContain(await spoken(child).innerText())
  await page.getByRole('button', { name: 'たまごを つつく' }).click({ force: true })
  expect(CRACKING).toContain(await page.getByRole('status').innerText())
  await child.leave()
})

test('画面が隠れている間は 止まり、動きを減らす端末では 歩かない', async () => {
  const child = await sitDown({ save })
  const { page } = child
  await spoken(child).waitFor()
  await child.hide()
  expect(await animation(child, '.stroll button')).toBe('cover-stroll paused')
  const before = await page.locator('.stroll p').textContent()
  await page.waitForTimeout(2500)
  expect(await page.locator('.stroll p').textContent()).toBe(before)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await page.locator('.stroll button').waitFor()
  expect(await animation(child, '.stroll button')).toMatch(/^none /)
  expect(await animation(child, '.stroll p')).toMatch(/^none /)
  await child.leave()
})

test.for([
  [800, 1180],
  [1180, 760],
  [1280, 627],
  [390, 760],
  [360, 640],
] as const)('%i×%i で、押す所は 動かず、ポンは 空いた所に居る', async ([width, height]) => {
  const child = await sitDown({ size: { width, height }, save })
  const { page } = child
  await spoken(child).waitFor()
  await page.evaluate(() => document.fonts.ready)
  const found = await page.evaluate(
    (lines) => {
      const boxes = () =>
        [...document.querySelectorAll('.cover button:not(.stroll button), .cover h1')].map((each) =>
          JSON.stringify(each.getBoundingClientRect()),
        )
      const stroll = document.querySelector<HTMLElement>('.stroll')!
      const area = stroll.getBoundingClientRect()
      // どちらの端まで歩いても、空いた所から出ない
      const outside = [0, 16_000].flatMap((time) =>
        [...stroll.querySelectorAll('p, button')].filter((each) => {
          for (const walking of each.getAnimations()) {
            walking.pause()
            walking.currentTime = time
          }
          const box = each.getBoundingClientRect()
          return (
            box.left < area.left - 1 ||
            box.right > area.right + 1 ||
            box.top < area.top - 1 ||
            box.bottom > area.bottom + 1
          )
        }),
      ).length
      const pon = stroll.querySelector('button')!.getBoundingClientRect()
      // どの つぶやきでも、上の はしから 出ない
      const said = stroll.querySelector('p')!
      const tooLong = lines.filter((line) => {
        said.textContent = line
        return said.getBoundingClientRect().top < area.top - 1
      })
      const withPon = boxes()
      stroll.style.display = 'none'
      return { outside, tooLong, size: Math.min(pon.width, pon.height), withPon, without: boxes() }
    },
    [...COVER_MURMURS, ...EGG_MURMURS, ...MURMURS, ...POKE_REPLIES],
  )
  expect(found.withPon).toEqual(found.without)
  expect(found.outside).toBe(0)
  expect(found.tooLong).toEqual([])
  expect(found.size).toBeGreaterThanOrEqual(48)
  await child.leave()
})
