import { globSync, readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { describe, expect, test } from 'vitest'
import { NEW_FORM_IDS, OLD_FORM_IDS, SNACKS } from '../src/game/growth'
import { isPicture, PICTURE_VIEW, pictureUrl } from '../src/parts/pictures'

const files = globSync('src/parts/pictures/*.svg')

describe('ポンとおやつの絵', () => {
  test('新しい姿と、親玉と、おやつには、全部絵がある。前の姿は ponArt.tsx が描く', () => {
    for (const form of [...NEW_FORM_IDS, 'oyadama', 'gold-egg']) {
      expect(isPicture(form), form).toBe(true)
      expect(pictureUrl(form), form).toBeTruthy()
    }
    for (const snack of SNACKS) expect(pictureUrl(`snack-${snack}`), snack).toBeTruthy()
    for (const form of OLD_FORM_IDS) expect(isPicture(form), form).toBe(false)
  })

  test('使わない絵を残さない', () => {
    const used = (name: string) => isPicture(name.replace(/-oops$/, '')) || SNACKS.some((s) => name === `snack-${s}`)
    expect(files.map((file) => basename(file, '.svg')).filter((name) => !used(name))).toEqual([])
  })

  test.each(files)('%s は、1枚で完結し、同じ広さで、軽い', (file) => {
    const svg = readFileSync(file, 'utf8')
    expect(svg).toContain(`viewBox="${PICTURE_VIEW}"`)
    // 絵の中からは、外の絵や字を読めない。字は線にしてある
    expect(svg).not.toMatch(/<text|<image|<script|href=|NaN|undefined/)
    expect(svg.length).toBeLessThan(45_000)
  })
})
