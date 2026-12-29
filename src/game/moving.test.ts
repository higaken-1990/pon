import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { SKILL_IDS } from '../lessons'
import { packSave, takeOverSave } from './moving'
import { newSaveData, parseSaveData, serializeSaveData } from './save'

const oldSave = readFileSync(new URL('../../e2e/saveFromOldVersion.json', import.meta.url), 'utf8')
const played = parseSaveData(oldSave, SKILL_IDS)
let store: Map<string, string>
let url: string

function arrive(hash: string) {
  vi.stubGlobal('location', { hash, pathname: '/' })
  takeOverSave(SKILL_IDS)
}
beforeEach(() => {
  store = new Map()
  url = '前のまま'
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  })
  vi.stubGlobal('history', { replaceState: (_: unknown, __: string, to: string) => (url = to) })
})
afterEach(() => vi.unstubAllGlobals())
const saved = () => parseSaveData(store.get('pon') ?? null, SKILL_IDS)

test('前の URL の記録を全部引き継ぎ、URL からは消す', () => {
  const hash = packSave(oldSave)
  expect(hash).toMatch(/^#hikkoshi=[\w-]+$/)
  arrive(hash)
  expect(saved()).toEqual(played)
  expect(played.courses['3'].helped).toBeGreaterThan(0)
  expect(url).toBe('/')
})
test('教科を選んだだけなら、まだ遊んでいないので引き継ぐ', () => {
  store.set('pon', serializeSaveData({ ...newSaveData(), subject: 'kokugo' }))
  arrive(packSave(oldSave))
  expect(saved()).toEqual(played)
})
test('新しい URL でもう遊んでいたら、そちらを残す', () => {
  const here = newSaveData()
  const newer = serializeSaveData({ ...here, courses: { ...here.courses, k1: { ...here.courses.k1, helped: 1 } } })
  store.set('pon', newer)
  arrive(packSave(oldSave))
  expect(store.get('pon')).toBe(newer)
  expect(url).toBe('/')
})
test.each([
  '#hikkoshi=',
  '#hikkoshi=%%%',
  '#hikkoshi=_____w',
  packSave('こわれた'),
  packSave('{"1":{"saved":"多い"}}'),
])('こわれた記録や、作り物の記録でも始められる: %s', (hash) => {
  arrive(hash)
  expect(saved()).toEqual(newSaveData())
  // 届いた物をそのまま置かず、決めた形に直してから置く
  expect([undefined, serializeSaveData(newSaveData())]).toContain(store.get('pon'))
  expect(url).toBe('/')
})
test('ほかの印には触らない', () => {
  arrive('#ouchi')
  expect(store.size).toBe(0)
  expect(url).toBe('前のまま')
})
