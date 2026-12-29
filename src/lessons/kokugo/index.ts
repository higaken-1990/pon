import { deal } from '../random'
import type { Course, Skill } from '../types'
import { BANK1 } from './bank1'
import { BANK3 } from './bank3'
import { toQuestion, type BankSkill } from './notation'

const toSkill = ({ id, teaching, flow, entries }: BankSkill): Skill => ({
  id,
  teaching,
  make: () => toQuestion(deal(entries), id, flow),
})

export const kokugo1: Course = {
  id: 'k1',
  subject: 'kokugo',
  grade: 1,
  name: '1年生コース',
  description: '1年生で ならう こくご',
  skills: BANK1.map(toSkill),
}

export const kokugo3: Course = {
  id: 'k3',
  subject: 'kokugo',
  grade: 3,
  name: '3年生コース',
  description: '3年生で ならう 国語',
  skills: BANK3.map(toSkill),
}
