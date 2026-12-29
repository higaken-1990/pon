import { describe, expect, test } from 'vitest'
import { seeded } from '../../test/seeded'
import { COURSES } from '../lessons'
import { drawSkill, newOrder, type Order } from './order'

const draw = (order: Order, skills = COURSES['3'].skills, known: readonly string[] = [], count = skills.length) => {
  const ids: string[] = []
  for (let i = 0; i < count; i++) {
    const drawn = drawSkill(order, skills, known)
    ids.push(drawn.skill.id)
    order = drawn.order
  }
  return { ids, order }
}

describe.each(Object.values(COURSES))('$name $subject', ({ skills }) => {
  const all = skills.map((skill) => skill.id)

  test('初めての時は最初の種類から始まり、一巡で全部が1回ずつ出て、続けて同じ種類が出ない', () => {
    for (let seed = 0; seed < 300; seed++) {
      const { ids } = seeded(seed, () => draw(newOrder(), skills, [], all.length * 3))
      expect(ids[0]).toBe(all[0])
      for (let round = 0; round < 3; round++)
        expect(ids.slice(round * all.length, (round + 1) * all.length).sort()).toEqual([...all].sort())
      ids.forEach((id, i) => expect(id).not.toBe(ids[i + 1]))
    }
  })
})

test('まだの種類、3学期の種類、教え終わった種類の順に出る', () => {
  const { skills } = COURSES['3']
  const known = ['carry', 'clock', 'shosu']
  const late = skills.filter((skill) => skill.late && !known.includes(skill.id)).map((skill) => skill.id)
  expect(late.length).toBeGreaterThan(0)
  for (let seed = 0; seed < 300; seed++) {
    const { ids } = seeded(seed, () => draw(newOrder(), skills, known))
    expect(ids.slice(-known.length).sort()).toEqual([...known].sort())
    expect(ids.slice(-known.length - late.length, -known.length).sort()).toEqual([...late].sort())
  }
})

test('全部教え終わった後も、続けて同じ種類は出ない', () => {
  const { skills } = COURSES.k1
  const known = skills.map((skill) => skill.id)
  for (let seed = 0; seed < 300; seed++) {
    const { ids } = seeded(seed, () => draw(newOrder(), skills, known, skills.length * 4))
    ids.forEach((id, i) => expect(id).not.toBe(ids[i + 1]))
    for (let round = 0; round < 4; round++)
      expect(new Set(ids.slice(round * known.length, (round + 1) * known.length)).size).toBe(known.length)
  }
})

test('毎回ちがう順になる', () => {
  const orders = Array.from({ length: 50 }, (_, seed) => seeded(seed, () => draw(newOrder()).ids.join()))
  expect(new Set(orders).size).toBeGreaterThan(40)
})

test('種類が1つだけでも止まらない', () => {
  const one = COURSES['3'].skills.slice(0, 1)
  expect(draw(newOrder(), one, [], 3).ids).toEqual(['carry', 'carry', 'carry'])
})
