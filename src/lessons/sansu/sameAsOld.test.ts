import { describe, expect, test } from 'vitest'
import { expectSameAsOld, expectSameTeaching, oldGame } from '../../../test/old'
import { sansu1, sansu3 } from '.'

describe.each([sansu1, sansu3])('$name が前の版と同じ', (course) => {
  const before = oldGame.COURSE[course.id]

  test('コースの名前と、教えることの順番', () => {
    const ids = Object.keys(oldGame.TEACH).filter((id) => String(oldGame.TEACH[id].g ?? 3) === course.id)
    expect(course).toMatchObject({ subject: 'sansu', grade: before.g, name: before.name, description: before.sub })
    expect(course.skills.map((skill) => skill.id)).toEqual(ids)
    expect(course.skills[0]?.id).toBe(before.first)
  })

  test.each(course.skills)('$id', (skill) => {
    expectSameTeaching(skill)
    expectSameAsOld(skill, 2000)
  })
})
