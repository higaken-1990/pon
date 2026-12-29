import { expect, test } from 'vitest'
import { oldGame } from '../../test/old'
import { COURSES } from './index'

test('5つのコースに、前の版の59種類が1回ずつ入っている', () => {
  for (const [id, course] of Object.entries(COURSES)) expect(course.id).toBe(id)
  const ids = Object.values(COURSES).flatMap((course) => course.skills.map((skill) => skill.id))
  expect(ids).toHaveLength(59)
  expect([...ids].sort()).toEqual(Object.keys(oldGame.TEACH).sort())
})

test('3学期の単元は、三角形・小数・2けたのかけ算・□の式', () => {
  const late = Object.values(COURSES).flatMap((course) => course.skills.filter((skill) => skill.late))
  expect(late.map((skill) => skill.id)).toEqual(['sankaku', 'shosu', 'mul2', 'shikaku'])
})
